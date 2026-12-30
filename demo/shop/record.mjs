// Records the mug shop with Retake: the bug at one commit, the retake at the other.
// It saves a real report that stays, owned by a new anonymous user. Needs Chrome:
// node demo/shop/record.mjs <bug commit> <fix commit>
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL ?? "https://retake-eosin.vercel.app";
const [bugCommit, fixCommit] = process.argv.slice(2);
assert(bugCommit && fixCommit, "usage: node demo/shop/record.mjs <bug commit> <fix commit>");
const STEPS = ["Type the code", "Press Apply", "Look at the total"];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const button = (page, name) => page.getByRole("button", { name, exact: true });

const dir = mkdtempSync(`${tmpdir()}/mug-shop-`);
function shopAt(commit) {
  const file = `${dir}/${commit}.html`;
  writeFileSync(file, execFileSync("git", ["show", `${commit}:demo/shop/index.html`]));
  return `file://${file}`;
}

// The shop is 640 x 360 at a real 3x scale, so its tab is recorded in 1920 x 1080.
const browser = await chromium.launch({
  channel: "chrome",
  args: [
    "--force-device-scale-factor=3",
    "--screen-info={3840x2700 devicePixelRatio=3}",
    "--auto-select-tab-capture-source-by-title=The Mug Shop",
  ],
});

/** Chrome leaves the pointer out when it has no real screen, so draw one where the mouse is. */
const drawPointer = () =>
  addEventListener("DOMContentLoaded", () => {
    const pointer = document.createElement("div");
    pointer.innerHTML =
      '<svg width="30" height="38" viewBox="0 0 15 19"><path d="M1 1v14l3.6-3.2 2.5 5.7 2.7-1.2-2.5-5.5H12z" fill="#111" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/></svg>';
    pointer.style.cssText = "position:fixed;left:-2px;top:-2px;pointer-events:none;transform:translate(-99px,0)";
    document.body.append(pointer);
    addEventListener("mousemove", (e) => (pointer.style.transform = `translate(${e.clientX}px,${e.clientY}px)`));
  });

async function openShop(commit) {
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
let at = [150, 320];
async function glide(shop, x, y, ms) {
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

/** Does the three steps in the shop and marks each one in Retake. `pace` is for steps 1, 2 and 3. */
async function take(retake, commit, total, pace) {
  at = [150, 320];
  const shop = await openShop(commit);
  if (await retake.getByRole("switch", { name: "Microphone on" }).count()) {
    await retake.getByRole("switch", { name: "Microphone on" }).click();
  }
  await button(retake, "Choose a screen and record").click();
  await button(retake, "Stop").waitFor({ timeout: 15_000 });
  const mark = () => retake.getByRole("button", { name: /^Mark/ }).click();
  await sleep(300);
  await mark();
  await glide(shop, 350, 142, 450 * pace[0]);
  await shop.mouse.down();
  await shop.mouse.up();
  await sleep(150 * pace[0]);
  await shop.keyboard.type("MUG20", { delay: 130 * pace[0] });
  await sleep(200 * pace[0]);
  await mark();
  await glide(shop, 556, 146, 550 * pace[1]);
  await sleep(150 * pace[1]);
  await shop.mouse.down();
  await sleep(90);
  await shop.mouse.up();
  await sleep(250 * pace[1]);
  assert.equal(await shop.locator("#total").textContent(), total);
  await mark();
  await glide(shop, 530, 262, 600 * pace[2]);
  await sleep(2600 * pace[2]);
  await button(retake, "Stop").click();
  await retake.waitForURL("**/edit/**");
  await shop.context().close();
}

/** Presses a button and waits until the server has it too. */
async function send(page, name) {
  const answer = page.waitForResponse((r) => r.request().method() === "POST" && !!r.request().headers()["next-action"]);
  await button(page, name).click();
  const response = await answer;
  await response.finished();
  assert(response.ok(), `${name}: ${response.status()}`);
}

try {
  const owner = await browser.newContext({
    viewport: { width: 1280, height: 860 },
    deviceScaleFactor: 1,
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const retake = await owner.newPage();
  await retake.goto(`${BASE}/record`);
  await take(retake, bugCommit, "$NaN", [1, 1, 1]);
  await retake.getByLabel("Name of the bug").fill("Discount code turns the total into $NaN");
  for (const [i, step] of STEPS.entries()) await retake.getByLabel(`Name of step ${i + 1}`).fill(step);
  await button(retake, "Save bug").click();
  await retake.waitForURL("**/report/**", { timeout: 60_000 });
  await button(retake, "Copy link").click();
  await retake.getByText("Link copied").waitFor();
  const link = await retake.evaluate(() => navigator.clipboard.readText());
  console.log("bug saved:", link);

  const developer = await (await browser.newContext()).newPage();
  await developer.goto(link);
  await send(developer, "I fixed it");

  await retake.reload();
  await retake.getByRole("link", { name: "Record a retake" }).click();
  await retake.waitForURL("**/retake");
  await take(retake, fixCommit, "$28.80", [1.35, 0.7, 1.1]);
  await button(retake, "Save retake").click();
  await retake.waitForURL(/\/report\/[^/]+$/, { timeout: 60_000 });
  await send(retake, "Fixed");
  await button(retake, "Change to still broken").waitFor();
  console.log("fixed:", link);
} finally {
  await browser.close();
}
