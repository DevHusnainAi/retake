// The mug shop for a recording: the page at a commit, in a tab of its own, with a mouse that moves like a hand.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { chromium } from "playwright-core";

export const STEPS = ["Type the code", "Press Apply", "Look at the total"];
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const dir = mkdtempSync(`${tmpdir()}/mug-shop-`);
function shopAt(commit) {
  const file = `${dir}/${commit}.html`;
  writeFileSync(file, execFileSync("git", ["show", `${commit}:demo/shop/index.html`]));
  return `file://${file}`;
}

// The shop is 640 x 360 at a real 3x scale, so its tab is recorded in 1920 x 1080.
export const launch = () => chromium.launch({
  channel: "chrome",
  args: [
    "--force-device-scale-factor=3",
    "--screen-info={3840x2700 devicePixelRatio=3}",
    "--auto-select-tab-capture-source-by-title=The Mug Shop",
  ],
});

/** Chrome leaves the pointer out when it has no real screen, so draw one where the mouse is. */
export const drawPointer = () =>
  addEventListener("DOMContentLoaded", () => {
    const pointer = document.createElement("div");
    pointer.innerHTML =
      '<svg width="30" height="38" viewBox="0 0 15 19"><path d="M1 1v14l3.6-3.2 2.5 5.7 2.7-1.2-2.5-5.5H12z" fill="#111" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/></svg>';
    pointer.style.cssText = "position:fixed;left:-2px;top:-2px;pointer-events:none;transform:translate(-99px,0)";
    document.body.append(pointer);
    addEventListener("mousemove", (e) => (pointer.style.transform = `translate(${e.clientX}px,${e.clientY}px)`));
  });

/** Where the mouse is. */
let at;

export async function openShop(browser, commit) {
  at = [150, 320];
  const context = await browser.newContext({ viewport: null });
  await context.addInitScript(drawPointer);
  const shop = await context.newPage();
  await shop.goto(shopAt(commit));
  const cdp = await context.newCDPSession(shop);
  const { windowId } = await cdp.send("Browser.getWindowForTarget");
  // The window has a frame of its own: ask for the size, then add what is missing.
  await cdp.send("Browser.setWindowBounds", { windowId, bounds: { width: 640, height: 360 } });
  await sleep(500);
  const [width, height] = await shop.evaluate(() => [1280 - innerWidth, 720 - innerHeight]);
  await cdp.send("Browser.setWindowBounds", { windowId, bounds: { width, height } });
  await sleep(500);
  assert.deepEqual(await shop.evaluate(() => [innerWidth, innerHeight, devicePixelRatio]), [640, 360, 3]);
  await shop.mouse.move(150, 320);
  return shop;
}

/** Moves the mouse like a hand does: slow, fast, slow. */
export async function glide(shop, x, y, ms) {
  const [x0, y0] = at;
  const start = performance.now();
  for (let t = 0; t < 1; ) {
    t = Math.min(1, (performance.now() - start) / ms);
    const s = t * t * (3 - 2 * t);
    await shop.mouse.move(x0 + (x - x0) * s, y0 + (y - y0) * s);
    await sleep(16);
  }
  at = [x, y];
}
