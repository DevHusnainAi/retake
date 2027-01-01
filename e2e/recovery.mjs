// Things that go wrong while recording: refresh, "Stop sharing", the limit, a full disk.
import assert from "node:assert/strict";
import { addReport, cleanUp, makeAnonymous, signIn } from "./cloud.mjs";
import { BASE, begin, button, clockScreen, dbAll, launch, pictures, readClock, SHOTS, sleep } from "./helpers.mjs";

const { browser, context, page } = await launch();

/** The screen, the camera and the storage, which a page can lose at any moment. */
const breaks = (context) =>
  context.addInitScript(() => {
    if (!navigator.mediaDevices) return;
    const ask = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (want) => {
      const stream = await ask(want);
      if (want.video) window.__unplug = () => (stream.getTracks()[0].stop(), stream.getTracks()[0].onended());
      return stream;
    };
  });

/** What a guest sees when something goes wrong, for a first video and for one that is recorded again. */
async function guest(open, path, name) {
  const context = await open();
  await clockScreen(context);
  await breaks(context);
  const page = await context.newPage();

  // Nothing chosen, and a full disk from the first second on. Both are back at the start.
  await page.goto(BASE + path);
  await sleep(800);
  await page.evaluate(() => {
    window.__pick = navigator.mediaDevices.getDisplayMedia;
    navigator.mediaDevices.getDisplayMedia = async () => {
      throw new DOMException("Permission denied", "NotAllowedError");
    };
  });
  await button(page, "Choose a screen").click();
  await page.getByText("No screen was shared, so nothing was recorded.").waitFor();
  await pictures(page, `${name}-no-screen`);
  await page.evaluate(() => {
    navigator.mediaDevices.getDisplayMedia = window.__pick;
    IDBObjectStore.prototype.put = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await button(page, "Choose a screen").click();
  await page.getByText("This browser has no room to store a recording.").waitFor({ timeout: 15_000 });
  await pictures(page, `${name}-no-room`);
  await button(page, "Choose a screen").waitFor();

  // Reloaded while it records: the same page has it.
  await begin(page, path);
  await sleep(2500);
  page.once("dialog", (dialog) => dialog.accept());
  await page.reload();
  await page.getByText("Your last recording is still here.").waitFor();
  await pictures(page, `${name}-still-here`);
  await page.getByRole("link", { name: "Continue" }).click();
  await page.getByRole("heading", { name: "Ready to share" }).waitFor();
  await button(page, "Delete and record again").click();
  await button(page, "Press again to delete it").click();
  await page.waitForURL(BASE + path);

  // The camera is unplugged, and there is no connection at the end.
  await begin(page, path);
  await page.evaluate(() => window.__unplug());
  await page.getByText("The camera stopped. Your recording goes on without it.").waitFor();
  await pictures(page, `${name}-camera-gone`);
  await sleep(1500);
  await context.setOffline(true);
  await button(page, "Stop recording").click();
  await page.getByRole("heading", { name: "You are offline" }).waitFor();
  await pictures(page, `${name}-offline`);
  await context.setOffline(false);
  await page.getByRole("heading", { name: "Ready to share" }).waitFor();
  await page.reload(); // while editing
  await page.getByRole("heading", { name: "Ready to share" }).waitFor();
  const [{ id }] = await dbAll(page, "drafts");

  // It is opened in two tabs and deleted in one.
  const other = await context.newPage();
  await other.goto(`${BASE}/edit/${id}`);
  await other.getByRole("heading", { name: "Ready to share" }).waitFor();
  await button(page, "Delete and record again").click();
  await button(page, "Press again to delete it").click();
  await page.waitForURL(BASE + path);
  if (path === "/record") await other.getByLabel("Title").fill("Typed too late");
  await sleep(300);
  assert.equal((await dbAll(page, "drafts")).length, 0, "a deleted recording came back");
  await other.reload();
  await other.getByRole("heading", { name: "Nothing to edit here" }).waitFor();
  await pictures(other, `${name}-nothing-here`);
  await other.close();

  // Over at once: there is nothing to see, and the way goes back to the start.
  await begin(page, path);
  await page.evaluate(() => window.__screen.stream.getVideoTracks()[0].dispatchEvent(new Event("ended")));
  await page.getByRole("heading", { name: "Nothing was recorded" }).waitFor();
  await pictures(page, `${name}-nothing-recorded`);
  await button(page, "Record again").click();
  await page.waitForURL(BASE + path);
  await page.getByRole("heading", { name: /^Record/ }).waitFor();
  assert.equal((await dbAll(page, "drafts")).length, 0);

  // A browser that stores nothing.
  await context.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new DOMException("blocked", "SecurityError");
    };
  });
  await page.reload();
  await page.getByText("This browser does not let Retake store anything").waitFor();
  assert.equal(await button(page, "Choose a screen").count(), 0, "a recording that would be lost can start");
  await pictures(page, `${name}-no-storage`);
  await page.goto(`${BASE}/edit/${id}`);
  await page.getByRole("heading", { name: "This recording did not open" }).waitFor();
  await pictures(page, `${name}-did-not-open`);
  await context.close();
  console.log(`OK a guest loses nothing at ${name}`);
}

try {
  const ann = await makeAnonymous();
  const first = await addReport(ann, "Which poster for spring?", 2, []);
  const open = async () => {
    const context = await browser.newContext({ permissions: ["microphone", "camera"] });
    context.setDefaultTimeout(10_000);
    await signIn(context, ann);
    return context;
  };
  await guest(open, "/record", "first");
  await guest(open, `/report/${first.id}/retake`, "again");

  await clockScreen(context);

  // Refresh in the middle of a recording. The browser warns first; the test accepts.
  await begin(page);
  await sleep(1000);

  const other = await context.newPage();
  await other.goto(BASE);
  await other.getByRole("link", { name: "Record a video" }).first().waitFor();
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
  const src = await page.locator("video").first().getAttribute("src");
  const seen = await readClock(page, src, [1]);
  console.log("after refresh:", seen.duration.toFixed(2), "s kept");
  assert(seen.duration > 2.5);

  await button(page, "Delete and record again").click();
  await button(page, "Press again to delete it").click();
  await page.waitForURL("**/record");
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
  await page.waitForFunction(() => document.querySelector("video")?.readyState >= 2);
  await pictures(page, "limit");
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
  await page.waitForFunction(() => document.querySelector("video")?.readyState >= 2);
  await pictures(page, "storage-full");
  console.log("full disk: kept what was stored");
  console.log("OK");
} finally {
  await browser.close();
  await cleanUp();
}
