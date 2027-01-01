// What people write, on the screen: a comment from the link and one from a guest who made the video, and
// for the maker the marks, the jumps, the history and deleting.
import assert from "node:assert/strict";
import { addRecording, addReport, admin, BASE, button, check, cleanUp, launch, makeAnonymous, makeUser, PHONE, SHOTS, signIn } from "./cloud.mjs";

const { browser, open } = await launch();
const isAction = (request) => request.method() === "POST" && !!request.headers()["next-action"];
const saved = async (page, act) => {
  const response = page.waitForResponse((r) => isAction(r.request()));
  await act();
  await (await response).finished();
};
const ready = (page) => page.waitForFunction(() => [...document.querySelectorAll("video")].every((v) => v.readyState >= 2 && !v.seeking));
const at = (page, nth, t) => page.waitForFunction(([nth, t]) => {
  const v = document.querySelectorAll("video")[nth];
  return v && Math.abs(v.currentTime - t) < 0.05 && !v.seeking;
}, [nth, t]);
const fits = async (page) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "scrolls sideways");
/** The connection breaks a second after the press. */
const failing = async (page, act) => {
  await page.route("**/*", async (route) => {
    if (!isAction(route.request())) return route.fallback();
    await new Promise((done) => setTimeout(done, 1000));
    return route.abort("internetdisconnected");
  });
  await act();
  await page.unroute("**/*");
};
try {
  const maker = await makeUser();
  const report = await addReport(maker, "The discount code breaks the total");

  // With only the link, on a phone: a name is enough, and the comment stays on its moment.
  const visitor = await (await open({ ...PHONE, viewport: { width: 390, height: 664 } })).newPage();
  await visitor.goto(`${BASE}/r/${report.token}`);
  await ready(visitor);
  const comment = visitor.getByRole("textbox", { name: /^Comment at/ });
  const comments = visitor.getByRole("region", { name: "Comments" });
  await visitor.getByRole("slider", { name: "Place in the video" }).fill("3.5");
  await at(visitor, 0, 3.5);
  await comment.fill("The total is empty here");
  await saved(visitor, () => button(visitor, "Comment").click());
  await comments.getByText("Guest", { exact: true }).waitFor();
  await visitor.getByLabel("Your name").fill("Sam");
  await comment.fill("The total is empty here");
  await saved(visitor, () => button(visitor, "Comment").click());
  await comments.getByText("The total is empty here").nth(1).waitFor(); // the other is from Guest
  await visitor.getByRole("slider", { name: "Place in the video" }).fill("0");
  await comments.getByRole("button", { name: "Go to 0:03" }).first().click(); // both are at that moment
  await at(visitor, 0, 3.5);
  await saved(visitor, () => visitor.getByRole("button", { name: /^React 👏/ }).click());
  await visitor.getByRole("button", { name: "React 👏, 1 so far" }).waitFor();
  await failing(visitor, async () => {
    await comment.fill("Second try");
    await button(visitor, "Comment").click();
    await comments.getByText("Second try").waitFor({ timeout: 500 });
    await visitor.getByText("That was not sent.").waitFor();
  });
  assert.equal(await comment.inputValue(), "Second try");
  await fits(visitor);
  await visitor.screenshot({ path: `${SHOTS}/comment-phone.png` });
  await visitor.reload();
  await ready(visitor);
  await comment.fill("x");
  assert.equal(await visitor.getByLabel("Your name").inputValue(), "Sam", "the name is not remembered");
  const first = check(await admin.from("replies").select().eq("report_id", report.id).order("created_at"));
  assert.deepEqual(first.map((r) => [r.name, r.text, r.from_link, r.step, r.seconds]), [
    ["Guest", "The total is empty here", true, 1, 0.5], ["Sam", "The total is empty here", true, 1, 0.5], ["Sam", "👏", true, 1, 0.5],
  ]);
  // The one from Guest has been seen, and the rest goes by the words of Sam's.
  for (const { id } of [first[0], first[2]]) check(await admin.from("replies").delete().eq("id", id));
  console.log("OK a comment from the link without an account, and one that failed");

  // A guest comments on their own video without an account. Their browser says that it is theirs.
  const guest = await makeAnonymous();
  const theirs = await addReport(guest, "Made without an account");
  const phone = await open({ ...PHONE, viewport: { width: 390, height: 664 } });
  await signIn(phone, guest);
  const dev = await phone.newPage();
  await dev.goto(`${BASE}/r/${theirs.token}`);
  await ready(dev);
  const text = dev.getByRole("textbox", { name: /^Comment at/ });
  await dev.getByRole("button", { name: /Step number 2/ }).tap();
  await at(dev, 0, 3);
  await text.fill("It is empty here");
  await dev.getByLabel("Your name").fill("Gus"); // asked, because something is written
  await saved(dev, () => button(dev, "Comment").click());
  assert.equal(await dev.getByText(/Sign in/).count(), 0);
  const list = (on) => on.getByRole("region", { name: "Comments" }).getByRole("listitem");
  await list(dev).filter({ hasText: "It is empty here" }).getByText("Gus").waitFor();
  await dev.getByText("As Gus").waitFor({ state: "attached" });
  await fits(dev);
  await dev.reload();
  await ready(dev);
  await dev.getByText("As Gus").waitFor({ state: "attached" }); // the account keeps the name
  await failing(dev, async () => {
    await text.fill("Second try");
    await text.press("Enter"); // on a phone it makes a line
    await button(dev, "Comment").click();
    await dev.getByText("That was not sent. Check your connection and try again.").waitFor();
  });
  assert.equal(await text.inputValue(), "Second try");
  console.log("OK a guest comments on their own video, and one that failed");

  // Two retakes. Step 2 begins at 2 s in the first one and at 4 s in the second.
  const one = await addRecording(maker, report.id, "retake", 8, [1, 2, 6], "still_broken");
  await addRecording(maker, report.id, "retake", 8, [1, 4, 6]);
  check(await admin.from("replies").insert([
    { report_id: report.id, name: "Olive", text: "Only in the first retake", from_link: false, retake_id: one.id, step: 1, seconds: 3 },
    { report_id: report.id, name: "Pat", text: "About the whole video", from_link: true },
    { report_id: report.id, name: "Pat", text: "👀", from_link: true, step: 0, seconds: 1 },
  ]));
  const desk = await open({ viewport: { width: 1440, height: 900 } });
  await signIn(desk, maker);
  const page = await desk.newPage();
  const row = (words) => list(page).filter({ hasText: words });
  const go = (words) => row(words).getByRole("button", { name: /^Go to/ });
  await page.goto(`${BASE}/r/${report.token}`);
  await ready(page);
  const marks = page.locator("[class*=marks]").getByRole("button");
  assert.equal(await marks.count(), 2, "a mark of another retake shows");
  assert.equal(await go("About the whole video").count(), 0);
  await row("The total is empty here").getByText("from the link").waitFor();
  assert.equal(await row("Only in the first retake").getByText("from the link").count(), 0);
  await go("The total is empty here").click();
  await at(page, 0, 3.5); // the same step, in whichever pair
  await at(page, 1, 4.5);
  await go("Only in the first retake").click();
  await page.getByText("This is an earlier recording").waitFor();
  await at(page, 1, 5); // 3 s into the step that begins at 2 s
  assert.equal(await marks.count(), 3);
  assert.equal(await page.evaluate(() => scrollY), 0);

  // The history has the retakes, and opens them.
  await page.getByText("History", { exact: true }).click();
  const history = page.getByRole("list", { name: "History" });
  assert.match(await history.locator("li", { has: page.locator("[aria-current]") }).innerText(), /Recording 2\s+Not yet/);
  await button(history, "Recording 3").click();
  await page.getByText("Is this one better?").waitFor();
  await button(history, "Recording 2").click();
  await button(page, "See the newest").click();
  await page.getByText("Is this one better?").waitFor();
  await button(history, "Recording 2").click();
  await page.getByText("This is an earlier recording").waitFor();
  await ready(page);

  // With the keyboard, and playing stops for writing.
  await marks.nth(1).focus();
  await page.keyboard.press("Enter");
  await at(page, 1, 2.5);
  await button(page, "Play").click();
  const field = page.getByRole("textbox", { name: /^Comment at/ });
  await field.click();
  await button(page, "Play").waitFor();
  await page.keyboard.type("Changed on my side");
  await page.keyboard.press("Shift+Enter");
  await page.keyboard.type("Watch the total");
  await page.getByLabel("Your name").fill("Olive");
  await saved(page, () => field.press("Enter"));
  await row("Changed on my side").waitFor();
  const rows = check(await admin.from("replies").select().eq("report_id", report.id).order("created_at"));
  assert.equal(rows.at(-1).text, "Changed on my side\nWatch the total");
  assert.deepEqual([rows.at(-1).name, rows.at(-1).from_link, rows.at(-1).retake_id], ["Olive", false, one.id]);
  await fits(page);
  await page.mouse.move(0, 0);
  await ready(page);
  await page.screenshot({ path: `${SHOTS}/story-desk.png`, fullPage: true });
  console.log("OK jumps, marks, the history and the right retake");

  await button(row("The total is empty here"), "Delete the comment from Sam").click();
  await saved(page, () => button(page, "Delete comment").click());
  await row("The total is empty here").waitFor({ state: "detached" });
  // A reaction too: its name can be anything.
  await button(row("👀"), "Delete the comment from Pat").click();
  await saved(page, () => button(page, "Delete comment").click());
  await row("👀").waitFor({ state: "detached" });
  assert.equal(check(await admin.from("replies").select("id").eq("report_id", report.id)).length, 3);
  console.log("OK the maker deletes a comment and a reaction");
} finally {
  await browser.close();
  await cleanUp();
}
