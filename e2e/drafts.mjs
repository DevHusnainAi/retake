// Recordings that are not saved: their tab counts them, to continue or delete them.
// Start the app first, then: node --env-file=.env.local e2e/drafts.mjs
import assert from "node:assert/strict";
import { addReport, BASE, button, cleanUp, launch, makeUser, SHOTS, signIn } from "./cloud.mjs";
import { begin, clockScreen, dbAll, sleep } from "./helpers.mjs";

const { browser, open } = await launch();
const nav = (page) => page.getByRole("navigation", { name: "Filters" });
const entry = (page) => nav(page).getByRole("link", { name: "Drafts" });

/** A retake that was left too, like the draft that is there. */
const addRetake = (page) =>
  page.evaluate(() => new Promise((ok, bad) => {
    const db = indexedDB.open("retake");
    db.onsuccess = () => {
      const tx = db.result.transaction("drafts", "readwrite");
      const store = tx.objectStore("drafts");
      store.getAll().onsuccess = ({ target: { result: [draft] } }) =>
        store.put({ ...draft, id: crypto.randomUUID(), kind: "retake", title: "Pay does nothing", createdAt: draft.createdAt - 86_400_000 });
      tx.oncomplete = () => (db.result.close(), ok());
      tx.onabort = () => bad(tx.error);
    };
  }));

try {
  const ann = await makeUser();
  await addReport(ann, "Pay does nothing", 2, [0.2, 0.8]);
  // Enough for a search.
  for (const title of ["One", "Two", "Three", "Four", "Five"]) await addReport(ann, title, 2, [0.2, 0.8]);
  const context = await open({ viewport: { width: 1440, height: 900 } });
  await signIn(context, ann);
  await clockScreen(context);
  const page = await context.newPage();
  await page.goto(BASE);
  await page.getByText("Pay does nothing").waitFor();
  await sleep(500); // drafts are read after the page shows
  assert.equal(await entry(page).count(), 0, "Drafts without a draft");

  await begin(page);
  await sleep(1200);
  await button(page, "Stop recording").click();
  await page.waitForURL("**/edit/**");
  await addRetake(page);
  await page.goto(BASE);
  await entry(page).waitFor();
  await entry(page).filter({ hasText: /Drafts\s*2$/ }).waitFor();
  assert.equal(await page.getByRole("link", { name: "Continue" }).count(), 0, "drafts between the bugs");

  await entry(page).click();
  await page.waitForURL("**/?show=drafts");
  await page.getByRole("status").getByText("Two drafts.", { exact: true }).waitFor();
  assert.equal(await page.locator("main li").count(), 2);
  assert.equal(await page.locator("main li").getByText("Only on this device").count(), 2);
  for (const [name, width, height] of [["desktop", 1440, 900], ["tablet", 1024, 768], ["phone", 390, 664], ["small", 320, 568]]) {
    await page.setViewportSize({ width, height });
    await page.reload();
    await page.locator("main li").first().waitFor();
    await page.screenshot({ path: `${SHOTS}/drafts-${name}.png` });
    const { x, width: wide } = await entry(page).boundingBox();
    assert.ok(x >= 0 && x + wide <= width, `${name}: Drafts is cut off`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} scrolls sideways`);
    await nav(page).getByRole("link", { name: "All" }).click();
    await page.getByText("Pay does nothing").waitFor();
    const peek = await entry(page).boundingBox();
    assert.ok(peek.x < width - 16, `${name}: nothing shows that there are drafts`);
    await page.screenshot({ path: `${SHOTS}/drafts-all-${name}.png` });
    await entry(page).click();
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  console.log("OK Drafts is only there with drafts, with a count, on every screen");

  const search = page.getByRole("searchbox");
  await search.fill("again pay");
  assert.equal(await page.locator("main li").count(), 1);
  await search.fill("zzz");
  await page.getByRole("status").getByText("No drafts found.", { exact: true }).waitFor();
  await search.fill("");
  assert.equal(await page.locator("main li").count(), 2);

  const retake = page.locator("main li").filter({ hasText: "Pay does nothing, recorded again" });
  await button(retake, "Delete").dblclick();
  await sleep(300);
  assert.equal(await page.locator("main li").count(), 2, "a double click deletes");
  const ask = page.getByRole("dialog", { name: "Delete this recording?" });
  await ask.getByText("“Pay does nothing, recorded again” is only on this device").waitFor();
  await page.screenshot({ path: `${SHOTS}/drafts-asking.png` });
  await button(ask, "Keep it").click();
  await button(retake, "Delete").and(page.locator(":focus")).waitFor();
  await page.keyboard.press("Enter");
  await button(ask, "Keep it").and(page.locator(":focus")).waitFor();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await entry(page).filter({ hasText: /Drafts\s*1$/ }).waitFor();
  assert.equal(await page.locator("main li").count(), 1);
  await ask.waitFor({ state: "hidden" });
  assert.ok(await page.locator("main li :focus").count(), "the focus is lost with the recording");
  await page.getByRole("status").getByText("Recording deleted").waitFor();

  await page.getByRole("link", { name: "Continue" }).click();
  await page.waitForURL("**/edit/**");
  await page.goBack();
  await button(page, "Delete").click();
  await button(ask, "Delete recording").click();
  await page.getByRole("status").getByText("Six videos.", { exact: true }).waitFor();
  await page.locator("main :focus").waitFor();
  assert.equal(await entry(page).count(), 0);
  assert.equal((await dbAll(page, "drafts")).length + (await dbAll(page, "chunks")).length, 0);
  console.log("OK search, continue, delete after a question, and then the videos again");
} finally {
  await browser.close();
  await cleanUp();
}
