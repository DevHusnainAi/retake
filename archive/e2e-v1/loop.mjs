// The whole product: record, share, "I fixed it", still broken, fixed. Two people, two browsers.
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { cleanUp, filesOf, launch, PHONE, savedBy, SHOTS, userIn } from "./cloud.mjs";
import { stillPath } from "../lib/still-rules.ts";
import { BASE, begin, button, clockScreen, dbAll, sleep } from "./helpers.mjs";

const { browser, open } = await launch();
const owner = await open({ permissions: ["microphone", "camera", "clipboard-read", "clipboard-write"] });
const shot = (page, name) => page.screenshot({ path: `${SHOTS}/${name}.png` });
const isAction = (request) => request.method() === "POST" && !!request.headers()["next-action"];
/** The page answers before it is saved, so wait for the server too. */
const saved = async (page, act) => {
  const response = page.waitForResponse((r) => isAction(r.request()));
  await act();
  await (await response).finished();
};
/** The connection breaks a second after the press: the answer is there at once, and goes away again. */
const failing = async (page, act, now, after) => {
  const slowly = async (route) => {
    if (!isAction(route.request())) return route.fallback();
    await sleep(1000);
    return route.abort("internetdisconnected");
  };
  await page.route("**/*", slowly);
  await act();
  await now.waitFor({ timeout: 300 });
  await after.waitFor();
  await now.waitFor({ state: "detached" });
  await page.unroute("**/*", slowly);
};
try {
  await clockScreen(owner);
  const page = await owner.newPage();
  await page.goto(BASE);
  await page.getByRole("link", { name: "Record a video" }).first().click();
  await page.waitForURL("**/record");
  await page.getByText("Uploaded only when you save it.").waitFor();
  assert.equal(await userIn(owner), null, "signed in before the first save");

  await begin(page);
  await sleep(1200);
  await button(page, "Mark step").click();
  await sleep(1300);
  await button(page, "Mark step").click();
  await sleep(1200);
  await button(page, "Stop").click();
  await page.waitForURL("**/edit/**");
  await page.getByLabel("Name of the video").fill("The save button does nothing");
  await page.getByLabel("Name of step 1").fill("Open the form");
  await page.getByLabel("Name of step 2").fill("Press Save");

  // The upload fails, then its answer is lost, then it works. The video is made once.
  await page.evaluate(() => {
    window.__made = 0;
    new MutationObserver(() => {
      const making = document.body.innerText.includes("Making your video");
      if (making && !window.__making) window.__made++;
      window.__making = making;
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
  });
  let uploads = 0;
  await page.route("**/object/upload/sign/**", async (route) => {
    if (route.request().method() !== "PUT") return route.fallback();
    uploads++;
    if (uploads === 1) return route.abort("internetdisconnected");
    if (uploads === 2) return route.fetch().then(() => route.abort("connectionreset"));
    await page.unroute("**/object/upload/sign/**");
    return route.fallback();
  });
  const failed = page.getByText("The upload did not work. Your recording is safe");
  await button(page, "Save video").click();
  await failed.waitFor({ timeout: 30_000 });
  await shot(page, "upload-failed");
  assert.equal((await dbAll(page, "drafts")).length, 1, "the draft is gone after a failed upload");
  assert.equal((await savedBy(owner)).length, 0, "a report was saved without its video");
  await button(page, "Try again").click();
  await page.getByText("Uploading").waitFor();
  await failed.waitFor({ timeout: 30_000 });

  // The last try is slow and as heavy as a real recording, to see the progress move: the browser
  // takes a small file in one piece and says 100% at once. An empty box in an mp4 changes nothing.
  await page.evaluate(() => {
    const { send } = XMLHttpRequest.prototype;
    XMLHttpRequest.prototype.send = function (video) {
      const box = new Uint8Array(6_000_000);
      new DataView(box.buffer).setUint32(0, box.length);
      box.set(new TextEncoder().encode("free"), 4);
      send.call(this, new Blob([video, box], { type: video.type }));
    };
  });
  const cdp = await owner.newCDPSession(page);
  const slow = (up) => cdp.send("Network.emulateNetworkConditions",
    { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: up });
  await cdp.send("Network.enable");
  await slow(1_500_000);
  await button(page, "Try again").click();
  const seen = new Set();
  let finishing = false;
  for (let i = 0; i < 100 && page.url().includes("/edit/"); i++) {
    const text = await page.getByText(/^\d+%$/).textContent({ timeout: 300 }).catch(() => null);
    if (text) seen.add(text);
    if (await page.getByText("Finishing…").count().catch(() => 0)) finishing = true;
    if (seen.size === 3) await shot(page, "uploading");
    await sleep(100);
  }
  await page.waitForURL("**/report/**");
  await slow(-1);
  assert.ok(seen.size > 4, `progress did not move: ${[...seen]}`);
  assert.ok(finishing, "stood still at the end");
  assert.equal(await page.evaluate(() => window.__made), 1, "the video was made again");
  const [bug] = await savedBy(owner);
  assert.equal((await dbAll(page, "drafts")).length, 0);
  assert.equal((await userIn(owner)).is_anonymous, true);
  console.log("OK saved on the third try, progress:", [...seen].join(" "));

  await button(page, "Copy link").click();
  await page.getByText("Link copied").waitFor();
  await shot(page, "report");
  const link = await page.evaluate(() => navigator.clipboard.readText());

  const phone = await open(PHONE);
  const dev = await phone.newPage();
  await dev.goto(link);
  await dev.getByRole("button", { name: /Press Save/ }).click();
  await dev.waitForFunction((t) => {
    const v = document.querySelector("video");
    return Math.abs(v.currentTime - t) < 0.01 && v.readyState >= 2;
  }, bug.steps[1].t);
  await shot(dev, "dev-bug");
  const claim = () => button(dev, "I fixed it").click();
  await failing(dev, claim, dev.getByText("Thank you", { exact: true }), dev.getByText("That was not sent."));
  await saved(dev, claim);
  await dev.getByText("Thank you", { exact: true }).waitFor();
  await shot(dev, "dev-claimed");
  console.log("OK the developer watched on a phone and said it is fixed");

  await page.goto(BASE);
  await page.getByText("Fix is in").waitFor();
  await shot(page, "library");
  await page.getByRole("link", { name: /The save button/ }).click();
  await page.getByText("Marked as fixed").waitFor();

  const retake = async (n) => {
    await page.getByRole("link", { name: "Record a retake" }).click();
    await page.waitForURL("**/retake");
    await begin(page, new URL(page.url()).pathname);
    await sleep(700 + 200 * n);
    await button(page, "Mark: Open the form").click();
    await sleep(900);
    await button(page, "Mark: Press Save").click();
    await sleep(900);
    await button(page, "Stop").click();
    await page.waitForURL("**/edit/**");
    await button(page, "Save retake").click();
    await page.waitForURL(/\/report\/[^/]+$/, { timeout: 40_000 });
    await page.getByText("Is it fixed?").waitFor();
    assert.equal(await page.getByText(/^Retake \d$/).count(), n);
  };
  // The first retake cannot upload its picture. It is saved all the same.
  const stills = /\/object\/upload\/sign\/.*\.jpg/;
  let refused = 0;
  await page.route(stills, (route) => (refused++, route.abort("internetdisconnected")));
  await retake(1);
  await page.unroute(stills);
  assert.ok(refused > 0, "no picture was sent");
  const notSaved = page.getByText("The result was not saved. Try again.");
  const press = (name) => page.getByRole("button", { name, exact: true }).click();
  await failing(page, async () => {
    await press("Fixed");
    assert.ok(await page.getByRole("button", { name: "Change to still broken" }).isDisabled(), "a second press is possible");
  }, page.getByRole("button", { name: "Change to still broken" }), notSaved);
  await failing(page, () => press("Still broken"), button(page, "Change to fixed"), notSaved);
  await saved(page, () => press("Still broken"));
  await button(page, "Change to fixed").waitFor();
  assert.equal(await notSaved.count(), 0);
  await dev.reload();
  await dev.locator("header").getByText("Still broken").waitFor();
  assert.equal(await dev.locator("video").count(), 2);
  await saved(dev, claim);
  await dev.getByText("Thank you", { exact: true }).waitFor();
  console.log("OK still broken, and the developer tried again");

  assert.equal(await page.getByText(/^Reply at/).count(), 0, "a result chose a moment for the reply");
  await page.reload();
  await page.getByText("Marked as fixed").nth(1).waitFor(); // the first one stays
  await retake(2);
  await saved(page, () => press("Fixed"));
  await button(page, "Change to still broken").waitFor();
  await page.waitForFunction(() => [...document.querySelectorAll("video")].every((v) => v.readyState >= 2));
  await page.screenshot({ path: `${SHOTS}/fixed.png`, fullPage: true });
  assert.equal(await page.getByText(/^Reply at/).count(), 0, "\"Fixed\" chose a moment for the reply");
  assert.equal(await page.getByText(/^Retake \d$/).count(), 2);
  await dev.reload();
  await dev.getByRole("region", { name: "Result" }).getByText("Fixed").waitFor();
  assert.equal(await button(dev, "I fixed it").count(), 0);
  await dev.waitForFunction(() => [...document.querySelectorAll("video")].every((v) => v.readyState >= 2));
  await shot(dev, "dev-fixed");
  const rows = await savedBy(owner);
  assert.deepEqual(rows.map((r) => r.verdict), [null, "still_broken", "fixed"]);
  const files = await filesOf(rows[0].reports.owner);
  const [first, , last] = rows.map((r) => stillPath(r.storage_path));
  assert.deepEqual(files.sort(), [...rows.map((r) => r.storage_path), first, last].sort());
  await page.goto(BASE);
  await page.locator("main article").getByText("Fixed", { exact: true }).waitFor();
  // To look at: the pictures in it were made by the browser.
  writeFileSync(`${SHOTS}/slack.png`, Buffer.from(await (await fetch(`${link}/preview`)).arrayBuffer()));
  console.log("OK fixed, and both sides see it");
} finally {
  await userIn(owner);
  await browser.close();
  await cleanUp();
}
