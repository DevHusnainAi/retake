// Films the clips of the home page: the real app, with the mug shop in it. Its bug and its retake are
// copies of the example's videos that belong to a test user, and they are deleted at the end.
// Start the app first, then: node --env-file=.env.local demo/shop/clips.mjs [record|fix|check]
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { admin, BASE, check, cleanUp, makeUser, PHONE, signIn } from "../../e2e/cloud.mjs";
import { EXAMPLE } from "../../lib/example.ts";
import { drawPointer, glide, launch, openShop, sleep, STEPS } from "./shop.mjs";

const BUG_COMMIT = "fb7943b";
const OUT = new URL("../../public/home/", import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const button = (page, name) => page.getByRole("button", { name, exact: true });

/** Films a page until the returned function is called with a name. The picture shown until it plays is how it ends. */
async function film(page) {
  const dir = mkdtempSync(`${tmpdir()}/clip-`);
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    const file = `${dir}/${frames.length}.jpg`;
    writeFileSync(file, data, "base64");
    frames.push({ file, at: metadata.timestamp });
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 95 });
  return async (name, box, width) => {
    const end = Date.now() / 1000;
    await cdp.send("Page.stopScreencast");
    const list = frames.map(({ file, at }, i) =>
      `file ${file}\nduration ${Math.max(0.001, (frames[i + 1]?.at ?? end) - at).toFixed(4)}`);
    writeFileSync(`${dir}/list.txt`, `${list.join("\n")}\nfile ${frames.at(-1).file}\n`);
    // The frames are larger than the page's own pixels.
    const scale = page.viewportSize().width;
    const [x, y, w, h] = [box.x, box.y, box.width, box.height].map((n) => `trunc(${n}*iw/${scale}/2)*2`);
    const ffmpeg = (...args) => execFileSync("ffmpeg", ["-v", "error", "-y", ...args]);
    const video = `${OUT}${name}.mp4`;
    ffmpeg("-f", "concat", "-safe", "0", "-i", `${dir}/list.txt`, "-an",
      "-vf", `crop=${w}:${h}:${x}:${y},scale=${width}:-2:flags=lanczos:in_range=full:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,fps=24,setsar=1`,
      "-c:v", "libx264", "-preset", "slow", "-crf", "27", "-pix_fmt", "yuv420p",
      "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "iec61966-2-1", "-movflags", "+faststart", video);
    ffmpeg("-sseof", "-0.5", "-i", video, "-frames:v", "1", "-quality", "80", `${OUT}${name}.webp`);
    console.log(name, `${frames.length} frames, ${(end - frames[0].at).toFixed(1)} s`);
  };
}

/** The box around all of these. */
async function around(page, selectors, space = 0) {
  const boxes = await Promise.all(selectors.map((selector) => page.locator(selector).first().boundingBox()));
  const x = Math.min(...boxes.map((b) => b.x)) - space;
  const y = Math.min(...boxes.map((b) => b.y)) - space;
  return {
    x, y,
    width: Math.max(...boxes.map((b) => b.x + b.width)) + space - x,
    height: Math.max(...boxes.map((b) => b.y + b.height)) + space - y,
  };
}

/** The example's bug, and its retake without a result, as this user's own. */
async function copyExample(user, { withRetake }) {
  const { title, recordings } = check(await admin.from("reports")
    .select("title, recordings(kind, steps, duration, storage_path)").eq("share_token", EXAMPLE)
    .order("created_at", { referencedTable: "recordings" }).single());
  const [id, token] = [randomUUID(), randomBytes(24).toString("base64url")];
  check(await admin.from("reports").insert({ id, owner: user.id, title, share_token: token }));
  const videos = admin.storage.from("videos");
  for (const { storage_path, ...recording } of [recordings[0], ...(withRetake ? [recordings.at(-1)] : [])]) {
    const recordingId = randomUUID();
    const path = `${user.id}/${id}/${recordingId}`;
    for (const end of ["", ".jpg"]) {
      const { data } = await videos.download(storage_path + end);
      if (data) check(await videos.upload(path + end, data, { contentType: end ? "image/jpeg" : "video/mp4" }));
    }
    check(await admin.from("recordings").insert({ ...recording, id: recordingId, report_id: id, storage_path: path }));
  }
  return { id, token };
}

const wide = { viewport: { width: 1024, height: 720 }, deviceScaleFactor: 1.5 };
const ready = (page) => page.waitForFunction(() =>
  [...document.querySelectorAll("video")].every((video) => video.readyState >= 3));

const clips = {
  /** Marking the steps of a bug while it is recorded. */
  async record(browser) {
    const page = await (await browser.newContext(wide)).newPage();
    await page.addInitScript(drawPointer);
    await page.goto(`${BASE}/record`);
    const microphone = page.getByRole("switch", { name: "Microphone on" });
    if (await microphone.count()) await microphone.click();
    const shop = await openShop(browser, BUG_COMMIT);
    await button(page, "Choose a screen and record").click();
    await button(page, "Stop").waitFor({ timeout: 15_000 });
    const mark = page.getByRole("button", { name: /^Mark/ });
    const box = await mark.boundingBox();
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.6);
    const press = () => page.mouse.down().then(() => sleep(90)).then(() => page.mouse.up());
    await sleep(300);
    const cut = await film(page);
    await sleep(500);
    await press();
    await glide(shop, 350, 142, 450);
    await shop.mouse.down();
    await shop.mouse.up();
    await shop.keyboard.type("MUG20", { delay: 120 });
    await sleep(250);
    await press();
    await glide(shop, 556, 146, 550);
    await shop.mouse.down();
    await sleep(90);
    await shop.mouse.up();
    await sleep(300);
    assert.equal(await shop.locator("#total").textContent(), "$NaN");
    await press();
    await glide(shop, 530, 262, 600);
    await sleep(1800);
    await cut("record", await around(page, [".frame", ".bar"], 12), 1280);
  },

  /** The developer watches the bug on a phone and presses "I fixed it". */
  async fix(browser) {
    const { token } = await copyExample(await makeUser(), { withRetake: false });
    const page = await (await browser.newContext({ ...PHONE, viewport: { width: 390, height: 700 } })).newPage();
    await page.goto(`${BASE}/r/${token}`);
    await ready(page);
    const cut = await film(page);
    await sleep(500);
    await button(page, "Play").tap();
    await page.waitForFunction(() => document.querySelector("video").currentTime > 4.6);
    await button(page, "I fixed it").tap();
    await page.getByText("Thank you.").waitFor();
    await sleep(2200);
    await cut("fix", { x: 0, y: 0, width: 390, height: 700 }, 640);
  },

  /** Both videos side by side, and the answer. */
  async check(browser) {
    const user = await makeUser();
    const { id } = await copyExample(user, { withRetake: true });
    const context = await browser.newContext(wide);
    await signIn(context, user);
    const page = await context.newPage();
    await page.addInitScript(drawPointer);
    await page.goto(`${BASE}/report/${id}`);
    await ready(page);
    const fixed = await button(page, "Fixed").boundingBox();
    const at = [fixed.x + fixed.width * 0.6, fixed.y + fixed.height * 0.6];
    await page.mouse.move(at[0], at[1] + 60);
    await page.getByRole("button", { name: `2 ${STEPS[1]}` }).evaluate((step) => step.click());
    await button(page, "Play").evaluate((play) => play.click());
    const cut = await film(page);
    await button(page, "Play again").waitFor({ timeout: 20_000 });
    await page.mouse.move(...at, { steps: 12 });
    await sleep(400);
    await page.mouse.down();
    await sleep(90);
    await page.mouse.up();
    await page.getByText("Change to still broken").waitFor();
    await sleep(2200);
    await cut("check", { x: 0, y: 0, width: 1024, height: 520 }, 1280);
  },
};

const names = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(clips);
const browser = await launch();
try {
  for (const name of names) await clips[name](browser);
} finally {
  await browser.close();
  await cleanUp();
}
