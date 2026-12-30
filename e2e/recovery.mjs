// Things that go wrong while recording: refresh, "Stop sharing", the limit, a full disk.
import assert from "node:assert/strict";
import { BASE, begin, button, clockScreen, dbAll, launch, readClock, SHOTS, sleep } from "./helpers.mjs";

const { browser, context, page } = await launch();
try {
  await clockScreen(context);

  // Refresh in the middle of a recording. The browser warns first; the test accepts.
  await begin(page);
  await sleep(1000);
  await button(page, "Mark step").click();
  const [mark] = await page.evaluate(() => window.__marks);

  const other = await context.newPage();
  await other.goto(BASE);
  await other.getByRole("link", { name: "Record a bug" }).first().waitFor();
  await sleep(500); // drafts are read after the page shows
  assert.equal(await other.getByText("Unfinished recording").count(), 0, "a live recording is offered for deletion");
  await other.close();

  await sleep(2600);
  let warned = false;
  page.once("dialog", (d) => ((warned = d.type() === "beforeunload"), d.accept()));
  await page.reload();
  assert(warned, "no warning before leaving");
  await page.goto(BASE);
  await page.getByText("Unfinished recording").waitFor();
  await page.screenshot({ path: `${SHOTS}/home-unfinished.png` });
  await page.getByRole("link", { name: "Continue" }).click();
  await page.waitForURL("**/edit/**");
  await page.locator("video").first().waitFor();
  const [draft] = await dbAll(page, "drafts");
  const src = await page.locator("video").first().getAttribute("src");
  const seen = await readClock(page, src, [draft.steps[0].t]);
  console.log("after refresh:", seen.duration.toFixed(2), "s kept, step error", (seen.clock[0] - mark).toFixed(3));
  assert(seen.duration > 2.5 && Math.abs(seen.clock[0] - mark) < 0.1);

  await page.goto(BASE);
  await button(page, "Delete").click();
  await button(page, "Yes, delete").click();
  await page.getByText("Unfinished recording").waitFor({ state: "detached" });
  assert.equal((await dbAll(page, "chunks")).length, 0);
  console.log("delete: draft and chunks gone");

  // The browser's own Stop sharing button ends the track.
  await begin(page);
  await sleep(1500);
  await page.evaluate(() => {
    const [track] = window.__screen.stream.getVideoTracks();
    track.stop();
    track.dispatchEvent(new Event("ended"));
  });
  await page.waitForURL("**/edit/**");
  await page.locator("video").first().waitFor();
  console.log("stop sharing: opened the edit page");

  // The limit, with every page timer dead, so only the one-second chunk event can catch it.
  await begin(page);
  await page.evaluate(() => {
    const now = performance.now.bind(performance);
    const ahead = 268_000; // as if 268 more seconds had passed
    performance.now = () => now() + ahead;
  });
  await page.getByText(/seconds left/).waitFor({ timeout: 8000 });
  await page.screenshot({ path: `${SHOTS}/near-limit.png` });
  await page.evaluate(() => {
    for (let i = setInterval(() => {}, 1e6); i > 0; i--) clearInterval(i);
    const now = performance.now.bind(performance);
    performance.now = () => now() + 31_000;
  });
  await page.waitForURL(/ended=limit/, { timeout: 5000 });
  await page.getByText("5 minute limit").waitFor();
  console.log("limit: stopped from the chunk event");

  // Storage fails part way.
  await begin(page);
  await sleep(2300);
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await page.waitForURL(/ended=storage/, { timeout: 5000 });
  await page.getByText("ran out of space").waitFor();
  await page.locator("video").first().waitFor();
  console.log("full disk: kept what was stored");
  console.log("OK");
} finally {
  await browser.close();
}
