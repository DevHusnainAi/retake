// The small window with the controls, where the browser has one.
import assert from "node:assert/strict";
import { BASE, button, dbAll, launch, SHOTS, sleep } from "./helpers.mjs";

// Real window sizes: a fixed viewport or --window-size would stretch the small window too, and
// the default headless screen has no room for a big one.
const { browser, context, page } = await launch({
  args: ["--screen-info={1920x1080}"],
  viewport: null,
});
const link = button(page, "Float these controls");
const windows = () => context.pages().length - 1;
const seconds = async () => {
  const [m, s] = (await page.getByRole("timer").innerText()).split(":");
  return m * 60 + +s;
};

async function record() {
  await page.goto(`${BASE}/record`);
  await sleep(1000);
  await button(page, "Choose a screen and record").click();
}
async function stop(from = page) {
  await button(from, "Stop").click();
  await page.waitForURL("**/edit/**");
}
async function resize(target, width, height) {
  const cdp = await context.newCDPSession(target);
  const { windowId } = await cdp.send("Browser.getWindowForTarget");
  await cdp.send("Browser.setWindowBounds", { windowId, bounds: { width, height } });
}
/**
 * Imitates the tiling: right after the window opens, the browser itself (DevTools protocol) makes
 * the real window bigger, without a click, as a window manager does. No size is faked in the page.
 */
const tile = (small) => resize(small, 1100, 850);
const width = () => page.evaluate(() => window.documentPictureInPicture.window?.outerWidth ?? 0);

try {
  await resize(page, 1280, 950);
  // Normal size: it opens by itself, stays and works.
  let opened = context.waitForEvent("page", { timeout: 8000 });
  await record();
  let small = await opened;
  await button(small, "Stop").waitFor({ timeout: 15000 });
  await sleep(1200);
  assert.equal(await link.count(), 0, "the link shows next to an open window");
  await button(small, "Mark step").click();
  await button(small, "Pause").click();
  await button(small, "Resume").waitFor();
  await small.screenshot({ path: `${SHOTS}/floating.png` });
  await button(small, "Resume").click();
  await sleep(600);
  // A person makes it big by hand, later.
  await tile(small);
  await sleep(2000);
  assert((await width()) > 660, "the window did not get big");
  let closed = small.waitForEvent("close");
  await stop(small);
  await closed;
  assert.equal((await dbAll(page, "drafts"))[0].steps.length, 1);

  // That big size is not used against the next one. Closed by hand, the link brings it back.
  opened = context.waitForEvent("page", { timeout: 8000 });
  await record();
  small = await opened;
  await button(small, "Stop").waitFor({ timeout: 15000 });
  assert.equal(windows(), 1);
  await page.evaluate(() => window.documentPictureInPicture.window.close());
  opened = context.waitForEvent("page", { timeout: 8000 });
  await link.click();
  await button(await opened, "Stop").waitFor();
  await stop();

  // Tiled: it closes at once and recording goes on in the tab.
  opened = context.waitForEvent("page", { timeout: 8000 });
  await record();
  small = await opened;
  closed = small.waitForEvent("close", { timeout: 1500 });
  await tile(small);
  await closed;
  await link.waitFor({ timeout: 15000 });
  const before = await seconds();
  await sleep(2100);
  assert((await seconds()) >= before + 2, "the time stopped");
  await page.screenshot({ path: `${SHOTS}/float-link.png` });
  await stop();
  const last = (await dbAll(page, "drafts")).sort((a, b) => b.createdAt - a.createdAt)[0];
  assert(last.duration >= before + 2, `only ${last.duration} s recorded`);

  // The next recording does not open it. The link does, and then it stays at any size.
  await record();
  await link.waitFor({ timeout: 15000 });
  assert.equal(windows(), 0, "it opened again by itself");
  opened = context.waitForEvent("page", { timeout: 8000 });
  await link.click();
  small = await opened;
  await tile(small);
  await sleep(2500);
  assert.equal(windows(), 1, "the window opened by hand was closed");
  assert((await width()) > 660, "the window did not get big");
  assert.equal(await link.count(), 0);
  await stop(small);

  // Blocked storage: it still closes, and recording still works.
  await context.addInitScript(() =>
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("blocked", "SecurityError");
      },
    }),
  );
  opened = context.waitForEvent("page", { timeout: 8000 });
  await record();
  small = await opened;
  closed = small.waitForEvent("close", { timeout: 1500 });
  await tile(small);
  await closed;
  await link.waitFor({ timeout: 15000 });
  await stop();

  // A browser without this kind of window shows no link.
  await context.addInitScript(() => delete window.documentPictureInPicture);
  await record();
  await button(page, "Stop").waitFor({ timeout: 15000 });
  assert.equal(await link.count(), 0);
  await stop();
  console.log("OK");
} finally {
  await browser.close();
}
