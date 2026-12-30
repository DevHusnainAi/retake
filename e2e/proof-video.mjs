// The proof video: records a bug and a retake with steps of other lengths, makes one video of both,
// and checks every single frame and the sound. Start the app first, then:
// node --env-file=.env.local e2e/proof-video.mjs
//
// The recorded screen shows a clock, so a frame says which moment it is from.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import ts from "typescript";
import { admin, check, cleanUp, launch, savedBy, SHOTS, userIn } from "./cloud.mjs";
import { begin, button, clockScreen, saveFile, sleep } from "./helpers.mjs";

const RATE = 24;
// Where the pictures are in the video, for two 1280x720 recordings.
const LEFT = { before: 40, after: 972 };
const TOP = 318;
const PICTURE = { width: 908, height: 511 };

/** Serves lib/ to the page, because no screen uses the proof video yet. */
export async function openMaker(page) {
  const root = new URL("..", import.meta.url).pathname;
  await page.route("**/__lib/*", (route) => {
    const name = route.request().url().split("/").at(-1);
    if (name === "mediabunny" || name === "aac-encoder") {
      const path = name === "mediabunny" ? "mediabunny/dist/bundles/mediabunny.mjs"
        : "@mediabunny/aac-encoder/dist/bundles/mediabunny-aac-encoder.mjs";
      const body = readFileSync(`${root}node_modules/${path}`, "utf8").replaceAll(/from\s*"mediabunny"/g, 'from "/__lib/mediabunny"');
      return route.fulfill({ contentType: "text/javascript", body });
    }
    const { outputText } = ts.transpileModule(readFileSync(`${root}lib/${name}.ts`, "utf8"), {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
    });
    const body = outputText.replaceAll(/(from|import\()\s*"(\.|@mediabunny|(?=mediabunny))\/?/g, '$1 "/__lib/');
    return route.fulfill({ contentType: "text/javascript", body });
  });
}

/** Makes the video in the page. Returns its address there, and what it took. */
export const make = (page, options) =>
  page.evaluate(async (options) => {
    const { makeProofVideo } = await import("/__lib/proof-video");
    const shares = [];
    const started = performance.now();
    const blob = await makeProofVideo({
      ...options, signal: new AbortController().signal, onProgress: (share) => shares.push(share),
    });
    return { url: URL.createObjectURL(blob), size: blob.size, seconds: (performance.now() - started) / 1000, shares };
  }, options);

const ffmpeg = (file, ...args) =>
  execFileSync("ffmpeg", ["-v", "error", "-i", file, ...args, "-"], { maxBuffer: 2 ** 30 });

/** The clock in every frame of this part of a video. */
function clocks(file, x, y, width, height) {
  const row = ffmpeg(file, "-vf", `format=gray,crop=${width}:1:${x}:${Math.round(y + height * 0.375)}`, "-f", "rawvideo");
  return Array.from({ length: row.length / width }, (_, n) => {
    let ticks = 0;
    for (let i = 0; i < 16; i++) if (row[n * width + Math.floor(((i + 0.5) * width) / 16)] > 100) ticks |= 1 << i;
    return ticks / 100;
  });
}
/** How bright the background of the clock is in every frame: less while a side waits. */
function brightness(file, x, y, width, height) {
  const at = ffmpeg(file, "-vf", `format=gray,crop=2:2:${x + width / 2}:${Math.round(y + height * 0.1)}`, "-f", "rawvideo");
  return Array.from({ length: at.length / 4 }, (_, n) => at[n * 4]);
}
const sound = (file) => {
  const bytes = ffmpeg(file, "-vn", "-ac", "1", "-ar", "48000", "-f", "f32le");
  return new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
};

async function record(page, path, pauses) {
  await begin(page, path);
  for (const [i, pause] of pauses.entries()) {
    await sleep(pause);
    if (i < pauses.length - 1) await button(page, /^Mark/).click();
  }
  await button(page, "Stop").click();
  await page.waitForURL("**/edit/**");
}

const { browser, open } = await launch();
const context = await open({ permissions: ["microphone", "camera"] });
try {
  await clockScreen(context);
  const page = await context.newPage();
  await record(page, "/record", [1200, 2600, 1500, 3000]);
  await page.getByLabel("Name of the bug").fill("Clock test");
  await button(page, "Save bug").click();
  await page.waitForURL(/\/report\/[^/]+$/, { timeout: 40_000 });
  await record(page, `${new URL(page.url()).pathname}/retake`, [2000, 1300, 2700, 1200]);
  await button(page, "Save retake").click();
  await page.waitForURL(/\/report\/[^/]+$/, { timeout: 40_000 });
  await page.getByText("Is it fixed?").waitFor();

  const rows = await savedBy(context);
  assert.equal(rows.length, 2);
  const urls = await Promise.all(rows.map(async (row) =>
    check(await admin.storage.from("videos").createSignedUrl(row.storage_path, 600)).signedUrl));
  const [before, after] = rows.map(({ steps, duration }, i) => ({ steps, duration, video: urls[i] }));
  const files = { before: `${SHOTS}/proof-before.mp4`, after: `${SHOTS}/proof-after.mp4`, out: `${SHOTS}/proof.mp4` };
  for (const side of ["before", "after"])
    execFileSync("curl", ["-sf", "-K", "-", "-o", files[side]], { input: `url = "${{ before, after }[side].video}"` });

  await openMaker(page);
  const made = await make(page, { title: "Clock test", before, after });
  await saveFile(page, made.url, files.out);
  console.log(`made in ${made.seconds.toFixed(1)} s, ${(made.size / 1e6).toFixed(1)} MB`);
  assert.ok(made.shares.every((share, i) => share > (made.shares[i - 1] ?? 0)) && made.shares.at(-1) === 1, "progress");

  // Worked out here again, and not with lib/sync.ts.
  const cuts = ({ steps, duration }) => [0, ...steps.map((s) => s.t), duration];
  const b = cuts(before), a = cuts(after);
  const parts = b.slice(1).map((end, i) => ({
    before: [b[i], end], after: [a[i], a[i + 1]], length: Math.max(end - b[i], a[i + 1] - a[i]),
  }));
  let total = 0;
  for (const part of parts) { part.start = total; total += part.length; }

  const probe = JSON.parse(execFileSync("ffprobe", ["-v", "error", "-count_frames", "-show_streams", "-show_format", "-of", "json", files.out]));
  const [picture, audio] = ["video", "audio"].map((type) => probe.streams.find((s) => s.codec_type === type));
  assert.equal(`${picture.codec_name} ${picture.width}x${picture.height} ${picture.avg_frame_rate} ${picture.pix_fmt}`, "h264 1920x1080 24/1 yuv420p");
  assert.equal(audio?.codec_name, "aac");
  for (const [name, length] of [["video", +picture.duration], ["audio", +audio.duration], ["file", +probe.format.duration]])
    assert.ok(Math.abs(length - (total + 1)) < 0.06, `${name} is ${length} s and not ${total + 1}`);
  const start = readFileSync(files.out).subarray(0, 64).indexOf("moov");
  assert.ok(start > 0, "moov is not at the front");

  // Every frame of both sides shows the moment it should, and the pictures dim only while they wait.
  for (const side of ["before", "after"]) {
    const box = [LEFT[side], TOP, PICTURE.width, PICTURE.height];
    const seen = clocks(files.out, ...box);
    const light = brightness(files.out, ...box);
    const source = clocks(files[side], 0, 0, 1280, 720);
    let worst = 0, held = 0;
    for (const [i, part] of parts.entries()) {
      const [from, to] = part[side];
      const report = [];
      for (let n = Math.ceil(part.start * RATE); n / RATE < part.start + part.length; n++) {
        const into = n / RATE - part.start;
        const time = Math.min(to, from + into);
        const want = source[Math.min(source.length - 1, Math.max(0, Math.ceil(time * RATE - 0.001) - 1))];
        const off = Math.abs(seen[n] - want);
        worst = Math.max(worst, off);
        assert.ok(off < 0.1, `${side}, part ${i}, ${into.toFixed(2)} s in: shows ${seen[n]} and not ${want}`);
        const waits = part.length - (to - from) > 0.1 && into > to - from + 0.001;
        if (waits) held++;
        if (Math.abs(into - (to - from)) > 0.05)
          assert.equal(light[n] < 95, waits, `${side}, part ${i}, ${into.toFixed(2)} s in: brightness ${light[n]}`);
        report.push(off);
      }
      const pick = [report[0], report[report.length >> 1], report.at(-1)].map((off) => off.toFixed(3));
      console.log(`${side} part ${i}: off by ${pick.join(", ")} s at the start, middle and end`);
    }
    console.log(`${side}: ${seen.length} frames, ${held} of them held, worst ${worst.toFixed(3)} s`);
    assert.ok(held > 10, "this side never waited");
  }

  // The ending: 24 frames, cobalt in the corner once it is full, and a word in the middle.
  const small = ffmpeg(files.out, "-vf", "scale=32:18:flags=area,format=rgb24", "-f", "rawvideo");
  const frames = small.length / (32 * 18 * 3);
  const pixel = (n, x, y) => [...small.subarray((n * 32 * 18 + y * 32 + x) * 3).subarray(0, 3)];
  const cobalt = ([r, g, blue]) => blue > 200 && r < 40 && g < 110;
  assert.equal(frames, Math.ceil(total * RATE) + RATE);
  assert.ok(!cobalt(pixel(frames - RATE - 1, 0, 0)), "the ending starts too early");
  for (let n = frames - RATE; n < frames; n++) assert.ok(cobalt(pixel(n, 0, 0)), `no ending in frame ${n}`);
  for (let n = frames - 14; n < frames; n++) assert.ok(cobalt(pixel(n, 31, 17)), `not full in frame ${n}`);

  // The sound is the After side's: the same where it plays, silent where it waits.
  const heard = sound(files.out), original = sound(files.after);
  const loud = (samples, from, to) => {
    const cut = samples.subarray(Math.round(from * 48000), Math.round(to * 48000));
    return Math.sqrt(cut.reduce((sum, v) => sum + v * v, 0) / cut.length);
  };
  let beeps = 0;
  for (const { start, length, after: [from, to] } of parts) {
    for (let t = 0.05; t + 0.1 < to - from; t += 0.05) {
      const want = loud(original, from + t, from + t + 0.05), got = loud(heard, start + t, start + t + 0.05);
      if (want > 0.02) beeps++;
      assert.ok(Math.abs(want - got) < 0.02 + want * 0.35, `sound at ${(start + t).toFixed(2)} s: ${got} and not ${want}`);
    }
    if (length - (to - from) > 0.2) assert.ok(loud(heard, start + to - from + 0.05, start + length - 0.05) < 0.001, "a wait is not silent");
  }
  assert.ok(loud(heard, total + 0.05, total + 0.95) < 0.001, "the ending is not silent");
  assert.ok(beeps > 3, "nothing to hear in the recording");
  console.log(`sound matches, ${beeps} loud moments`);
  console.log("OK");
} finally {
  await userIn(context);
  await browser.close();
  await cleanUp();
}
