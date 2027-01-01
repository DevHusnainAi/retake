// Cutting the start and the end before the link is made. The screen shows a clock, the camera and a tone change with
// every second of it, and what is shared is measured against the whole recording at both ends.
// Start the app first, then: node --env-file=.env.local e2e/cut.mjs
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { addReport, admin, button, check, cleanUp, launch, makeUser, savedBy, SHOTS, signIn, videoUrl } from "./cloud.mjs";
import { writeFileSync } from "node:fs";
import { begin, clockScreen, dbAll, pictures, readClock, sleep } from "./helpers.mjs";

/** A camera that is white, and a microphone that sounds, in every even second of the clock. */
const inputs = () => {
  if (!navigator.mediaDevices) return;
  navigator.mediaDevices.getUserMedia = async ({ video }) => {
    const even = () => Math.floor(performance.now() / 1000) % 2 === 0;
    if (video) {
      const canvas = Object.assign(document.createElement("canvas"), { width: 640, height: 480 });
      const ctx = canvas.getContext("2d");
      setInterval(() => {
        ctx.fillStyle = even() ? "#fff" : "#000";
        ctx.fillRect(0, 0, 640, 480);
      }, 16);
      return canvas.captureStream(30);
    }
    const audio = new AudioContext();
    addEventListener("click", () => audio.resume(), true); // Chrome keeps it silent until the first press
    const [tone, gain, end] = [audio.createOscillator(), audio.createGain(), audio.createMediaStreamDestination()];
    tone.connect(gain).connect(end);
    tone.start();
    setInterval(() => (gain.gain.value = even() ? 0.5 : 0), 4);
    return end.stream;
  };
};
/** The moments when the tone starts or stops, and when the corner with the camera changes. */
const changes = (page, src) =>
  page.evaluate(async (src) => {
    const audio = new AudioContext();
    const sound = await audio.decodeAudioData(await (await fetch(src)).arrayBuffer());
    const wave = sound.getChannelData(0);
    const size = Math.round(sound.sampleRate / 200);
    const tones = [];
    let was;
    for (let i = 0; i + size < wave.length; i += size) {
      const on = wave.subarray(i, i + size).some((v) => Math.abs(v) > 0.15);
      if (was !== undefined && on !== was) tones.push(i / sound.sampleRate);
      was = on;
    }
    const video = Object.assign(document.createElement("video"), { src, muted: true });
    await new Promise((ok) => (video.onloadeddata = ok));
    const canvas = Object.assign(document.createElement("canvas"), { width: video.videoWidth, height: video.videoHeight });
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const flips = [];
    let last;
    for (let t = 0; t < video.duration - 0.05; t += 1 / 24) {
      await new Promise((ok) => ((video.onseeked = ok), (video.currentTime = t + 0.005)));
      ctx.drawImage(video, 0, 0);
      const [x, y] = [canvas.height * 0.15, canvas.height * 0.85];
      const white = ctx.getImageData(x, y, 1, 1).data[0] > 127;
      if (last !== undefined && white !== last) flips.push(t);
      last = white;
    }
    return { tones, flips };
  }, src);
/** The clock in every frame of the saved file. Not read in the browser: on a busy computer that draws an old picture. */
const clocksOf = async ({ storage_path }) => {
  const file = `${SHOTS}/cut-shared.mp4`;
  writeFileSync(file, Buffer.from(await check(await admin.storage.from("videos").download(storage_path)).arrayBuffer()));
  const line = execFileSync("ffmpeg", ["-v", "error", "-i", file, "-vf", "crop=iw:4:0:ih*0.375,scale=16:1:flags=area", "-pix_fmt", "gray", "-f", "rawvideo", "-"]);
  return Array.from({ length: line.length / 16 }, (_, n) => line.subarray(n * 16, n * 16 + 16).reduce((ticks, v, i) => ticks + (v > 127 ? 1 << i : 0), 0) / 100);
};
const clockAt = (clocks, t) => clocks[Math.floor(t * 24)]; // the frames of an export are even
/** How far the changes are from the full seconds of the clock, where the clock is `zero` at the start. */
const offsets = (times, zero) => times.map((t) => ((((t + zero + 0.5) % 1) + 1) % 1) - 0.5);
const near = (a, b, most, what) => {
  console.log(`   ${what}: ${a.toFixed(3)} and ${b.toFixed(3)}`);
  assert.ok(Math.abs(a - b) <= most, `${what}: ${a} is not ${b}`);
};

const { browser, open } = await launch();
const start = (page) => page.getByRole("slider", { name: "Start of the video" });
const end = (page) => page.getByRole("slider", { name: "End of the video" });
const value = async (handle) => Number(await handle.inputValue());
const first = (page) => page.getByRole("region", { name: "Video" }).locator("video").first();
const record = async (user, seconds, path, during) => {
  const context = await open({ viewport: { width: 1440, height: 900 } });
  if (user) await signIn(context, user);
  await clockScreen(context);
  await context.addInitScript(inputs);
  const page = await context.newPage();
  await begin(page, path);
  await during?.(page);
  await sleep(seconds * 1000);
  await button(page, "Stop recording").click();
  await end(page).waitFor({ timeout: 20_000 });
  await first(page).evaluate((v) => v.readyState >= 2 || new Promise((ok) => (v.onloadeddata = ok)));
  return { context, page };
};
/** With the keys: a second at a time, then a tenth. */
const press = async (page, handle, tenths) => {
  await handle.focus();
  for (let i = 0; i < Math.floor(Math.abs(tenths) / 10); i++) await page.keyboard.press(tenths > 0 ? "PageUp" : "PageDown");
  for (let i = 0; i < Math.abs(tenths) % 10; i++) await page.keyboard.press(tenths > 0 ? "ArrowRight" : "ArrowLeft");
};
const share = async (page) => {
  const name = page.getByLabel("From", { exact: true });
  if (await name.count()) await name.fill("Ann");
  await button(page, "Get the link").click();
  await page.waitForURL("**/r/**", { timeout: 40_000 });
};

async function sync() {
  const ann = await makeUser();
  const { context, page } = await record(ann, 8);
  const src = await first(page).getAttribute("src");
  const length = await value(end(page));
  await pictures(page, "cut-whole");
  await page.setViewportSize({ width: 1440, height: 900 });
  await press(page, start(page), 23);
  await press(page, end(page), -17);
  const [from, to] = [await value(start(page)), await value(end(page))];
  near(from, 2.3, 0.001, "the start");
  near(to, length - 1.7, 0.001, "the end");
  await pictures(page, "cut-both-ends");
  await page.setViewportSize({ width: 1440, height: 900 });
  const whole = await readClock(page, src, [0.02, from + 0.02, to - 0.06]);
  // Play shows only what stays.
  await start(page).focus();
  await page.evaluate(() => {
    window.__seen = [];
    const video = document.querySelector("section[aria-label=Video] video");
    video.addEventListener("timeupdate", () => !video.paused && window.__seen.push(video.currentTime));
  });
  await button(page, "Play").first().click();
  await button(page, "Play again").waitFor({ timeout: 15_000 });
  const seen = await page.evaluate(() => window.__seen);
  assert.ok(Math.min(...seen) >= from - 0.02 && Math.max(...seen) <= to + 0.05, `it played ${seen.at(0)} to ${seen.at(-1)}, not ${from} to ${to}`);
  await page.reload(); // the cut is kept
  await end(page).waitFor();
  near(await value(start(page)), from, 0.001, "the start after a reload");
  await share(page);

  const [saved] = await savedBy(context);
  const url = await videoUrl(page, saved);
  const fileLength = await page.evaluate((src) => new Promise((ok) => {
    const video = Object.assign(document.createElement("video"), { src, onloadedmetadata: () => ok(video.duration) });
  }), url);
  near(saved.duration, to - from, 0.001, "the length that is saved");
  near(fileLength, to - from, 0.06, "the length of the file");
  const clocks = await clocksOf(saved);
  assert.ok(clocks.every((c, i) => !i || c >= clocks[i - 1]), "the frames are out of order");
  near(clocks[0], whole.clock[1], 0.05, "the clock at the start");
  near(clockAt(clocks, saved.duration - 0.06), whole.clock[2], 0.05, "the clock at the end");
  const after = await changes(page, url);
  assert.ok(after.tones.length >= 3 && after.flips.length >= 3, `there is too little to measure: ${JSON.stringify(after)}`);
  const toneAfter = offsets(after.tones, clocks[0]);
  near(toneAfter[0], 0, 0.06, "the sound beside the clock, at the start");
  near(toneAfter.at(-1), 0, 0.06, "the sound beside the clock, at the end");
  const camera = offsets(after.flips, clocks[0]);
  near(camera[0], 0, 0.12, "the camera beside the clock, at the start");
  near(camera.at(-1), 0, 0.12, "the camera beside the clock, at the end");
  assert.equal((await dbAll(page, "drafts")).length, 0);
  console.log("OK cut at both ends: the screen, the camera and the sound are in step, and the length is right");
}

/** A retake: the steps move along and are never cut off. */
async function steps() {
  const ann = await makeUser();
  const report = await addReport(ann, "With steps", 6, [1, 3]);
  const at = [];
  const { context, page } = await record(ann, 2.5, `/report/${report.id}/retake`, async (page) => {
    for (const name of ["Step number 1", "Step number 2"]) {
      await sleep(2000);
      await button(page, `Mark: ${name}`).evaluate((b) => {
        b.click();
        window.__at = [...(window.__at ?? []), performance.now() / 1000];
      });
    }
    at.push(...(await page.evaluate(() => window.__at)));
  });
  const [draft] = await dbAll(page, "drafts");
  await start(page).focus();
  await page.keyboard.press("End");
  near(await value(start(page)), draft.steps[0].t, 0.001, "the start stops at the first step");
  await end(page).focus();
  await page.keyboard.press("Home");
  near(await value(end(page)), draft.steps[1].t, 0.001, "the end stops at the last step");
  await press(page, start(page), -5);
  await press(page, end(page), 9);
  await pictures(page, "cut-steps");
  await share(page);
  const saved = (await savedBy(context)).find((row) => row.kind === "retake");
  assert.equal(saved.steps.length, 2);
  const clocks = await clocksOf(saved);
  for (const i of [0, 1]) near(clockAt(clocks, saved.steps[i].t + 0.01), at[i], 0.15, `the clock at step ${i + 1}`);
  console.log("OK the steps of a retake move with the cut, and stay in it");
}

/** By touch, at least a second, undone, and when the browser cannot make the cut. */
async function rest() {
  const { context, page } = await record(null, 5);
  const box = await end(page).evaluate((el) => {
    const { left, top, width, height } = el.getBoundingClientRect();
    return { x: left + width - 24, y: top + height / 2, width };
  });
  const cdp = await context.newCDPSession(page);
  const touch = (type, x) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y: box.y }] });
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true });
  const length = await value(end(page));
  await touch("touchStart", box.x);
  for (let i = 1; i <= 8; i++) await touch("touchMove", box.x - (box.width / 4) * (i / 8));
  await touch("touchEnd");
  assert.ok((await value(end(page))) < length - 0.5, "a finger does not move the end");
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: false });
  await start(page).focus();
  await page.keyboard.press("End");
  near((await value(end(page))) - (await value(start(page))), 1, 0.001, "what always stays");
  await button(page, "Undo").click();
  near(await value(end(page)), length, 0.001, "the end after undo");
  near(await value(start(page)), 0, 0.001, "the start after undo");

  await page.evaluate(() => {
    window.__configure = VideoEncoder.prototype.configure;
    VideoEncoder.prototype.configure = () => {
      throw new Error("No encoder");
    };
  });
  await page.getByLabel("From", { exact: true }).fill("Ann");
  await press(page, start(page), 10);
  await button(page, "Get the link").click();
  await page.getByText("Cutting the video did not work. Your recording is safe in this browser.").waitFor({ timeout: 20_000 });
  assert.equal((await dbAll(page, "drafts")).length, 1);
  await pictures(page, "cut-failed");
  // Another cut is made by itself after half a second, and the full video must not be that one.
  await page.setViewportSize({ width: 1440, height: 900 });
  await press(page, start(page), 1);
  await sleep(1000);
  await page.evaluate(() => (VideoEncoder.prototype.configure = window.__configure));
  await button(page, "Share the full video").click();
  await page.waitForURL("**/r/**", { timeout: 40_000 });
  const [saved] = await savedBy(context);
  near(saved.duration, length, 0.001, "the full video");
  console.log("OK by touch, undone, and the full video when cutting fails");
}

const only = process.argv[2];
try {
  for (const [name, test] of Object.entries({ sync, steps, rest })) if (!only || only === name) await test();
} finally {
  await browser.close();
  await cleanUp();
}
