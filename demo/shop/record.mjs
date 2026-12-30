// Records the mug shop with Retake: the bug at one commit, the retake at the other.
// It saves a real report that stays, owned by a new anonymous user. Needs Chrome:
// node demo/shop/record.mjs <bug commit> <fix commit>
import assert from "node:assert/strict";
import { glide, launch, openShop, sleep, STEPS } from "./shop.mjs";

const BASE = process.env.BASE_URL ?? "https://retake-eosin.vercel.app";
const [bugCommit, fixCommit] = process.argv.slice(2);
assert(bugCommit && fixCommit, "usage: node demo/shop/record.mjs <bug commit> <fix commit>");
const button = (page, name) => page.getByRole("button", { name, exact: true });

const browser = await launch();

/** Does the three steps in the shop and marks each one in Retake. `pace` is for steps 1, 2 and 3. */
async function take(retake, commit, total, pace) {
  const shop = await openShop(browser, commit);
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
