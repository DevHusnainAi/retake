// What the recorder and the editor do with what people give them: a webcam that stays in step with the screen, a retake
// of an older video that has steps, the time bar without steps, and a browser that says no.
// Start the app first, then: node --env-file=.env.local e2e/recording.mjs
import assert from "node:assert/strict";
import { addReport, BASE, button, cleanUp, launch, makeUser, savedBy, SHOTS, signIn, videoUrl } from "./cloud.mjs";
import { begin, clockScreen, pictures, readClock, sleep } from "./helpers.mjs";

const { browser, open } = await launch();

/** The camera is white on every even second of the screen's clock, and black on odd ones. */
async function webcam() {
  const ann = await makeUser();
  const context = await open();
  await signIn(context, ann);
  await clockScreen(context);
  await context.addInitScript(() => {
    if (!navigator.mediaDevices) return;
    const real = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (want) => {
      if (!want.video) return real(want);
      const canvas = Object.assign(document.createElement("canvas"), { width: 640, height: 480 });
      const ctx = canvas.getContext("2d");
      setInterval(() => {
        ctx.fillStyle = Math.floor(performance.now() / 1000) % 2 ? "#000" : "#fff";
        ctx.fillRect(0, 0, 640, 480);
      }, 33);
      return canvas.captureStream(30);
    };
  });
  const page = await context.newPage();
  await begin(page);
  await sleep(6000);
  await button(page, "Stop recording").click();
  await page.getByLabel("From", { exact: true }).fill("Ann");
  await button(page, "Get the link").click();
  await page.waitForURL("**/r/**", { timeout: 40_000 });
  const [saved] = await savedBy(context);
  const address = await videoUrl(page, saved);
  const flips = await page.evaluate(async (src) => {
    const video = Object.assign(document.createElement("video"), { src, muted: true });
    await new Promise((ok) => (video.onloadeddata = ok));
    const canvas = Object.assign(document.createElement("canvas"), { width: video.videoWidth, height: video.videoHeight });
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const out = [];
    let last;
    for (let t = 0; t < video.duration - 0.05; t += 1 / 24) {
      await new Promise((ok) => ((video.onseeked = ok), (video.currentTime = t + 0.005)));
      ctx.drawImage(video, 0, 0);
      const white = ctx.getImageData(canvas.height * 0.15, canvas.height * 0.85, 1, 1).data[0] > 127;
      if (last !== undefined && white !== last) out.push(t);
      last = white;
    }
    return out;
  }, address);
  const { clock } = await readClock(page, address, [0.02]);
  const first = 1 - (clock[0] % 1);
  assert.ok(flips.length >= 4, "the webcam froze");
  for (const t of flips) assert.ok(Math.abs(((((t - first + 0.5) % 1) + 1) % 1) - 0.5) < 0.12, `the webcam is out of step at ${t}`);
  console.log("OK the webcam stays in step with the screen");
}

/** One step is marked while recording, and one in the editor. */
async function steps() {
  const ann = await makeUser();
  const report = await addReport(ann, "Made with steps", 8, [1.5, 3]);
  const context = await open();
  await signIn(context, ann);
  await clockScreen(context);
  const page = await context.newPage();
  await page.goto(`${BASE}/report/${report.id}/retake`);
  await page.getByText("Show “Made with steps” the same way").waitFor();
  const first = page.getByLabel("The first video", { exact: true });
  await first.and(page.locator("video")).evaluate((video) => video.readyState || new Promise((ok) => (video.onloadedmetadata = ok)));
  await page.getByRole("button", { name: /Step number 2/ }).click();
  await page.waitForFunction(() => Math.abs(document.querySelector("figure video").currentTime - 3) < 0.1);
  await begin(page, `/report/${report.id}/retake`);
  await sleep(1200);
  await button(page, "Mark: Step number 1").click();
  await sleep(1800);
  await button(page, "Stop recording").click();
  await page.waitForURL("**/edit/**");
  await button(page, "Get the link").click();
  await page.getByText("Mark “Step number 2” first.").waitFor();
  await button(page, "Mark here").click(); // at 0:00, before step 1
  await page.getByText("This has to come after “Step number 1”").first().waitFor();
  await page.screenshot({ path: `${SHOTS}/retake-steps.png` });
  await page.reload(); // what was marked is kept
  await page.getByRole("list", { name: "Steps" }).getByRole("button", { name: /Step number 2/ }).click();
  await page.getByRole("slider", { name: "Place in the video" }).evaluate((bar) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(bar, "2.4");
    bar.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await button(page, "Move here").click();
  await button(page, "Get the link").click();
  await page.waitForURL("**/r/**", { timeout: 40_000 });
  const retake = (await savedBy(context)).find((row) => row.kind === "retake");
  assert.deepEqual(retake.steps.map((step) => step.label), ["Step number 1", "Step number 2"]);
  assert.ok(retake.steps[0].t > 1 && retake.steps[0].t < retake.steps[1].t);
  console.log("OK a retake marks the steps of the first video");
}

/** A new video has no steps, so its time bar is one piece as wide as there is room. */
async function bar() {
  const ann = await makeUser();
  const report = await addReport(ann, "Made without steps", 8, []);
  const context = await open();
  await signIn(context, ann);
  const page = await context.newPage();
  await page.goto(`${BASE}/report/${report.id}`);
  const line = page.getByRole("slider", { name: "Place in the video" });
  await line.waitFor();
  const part = await line.boundingBox();
  assert.ok(part.width > 200, `the bar is ${part.width} px`);
  await page.mouse.click(part.x + part.width / 2, part.y + part.height / 2);
  const time = await page.locator("video").evaluate((video) => video.currentTime);
  assert.ok(Math.abs(time - 4) < 0.2, `half of the bar is ${time}`);
  console.log("OK the time bar of a video without steps");
}

/** Blocked, missing, and in use by another program. Each says what to do, and recording goes on without. */
async function denied() {
  const context = await open();
  await clockScreen(context);
  await context.addInitScript(() => {
    if (!navigator.mediaDevices) return;
    const name = { "#missing": "NotFoundError", "#busy": "NotReadableError" }[location.hash] ?? "NotAllowedError";
    navigator.mediaDevices.getUserMedia = async () => {
      throw new DOMException("No", name);
    };
    if (location.hash === "#phone") navigator.mediaDevices.getDisplayMedia = undefined;
  });
  const page = await context.newPage();
  for (const [hash, says] of [
    ["#blocked", (it) => `Your browser is blocking the ${it}.`],
    ["#missing", (it) => `No ${it} found.`],
    ["#busy", (it) => `The ${it} did not start. Close other programs`],
  ]) {
    await page.goto("about:blank");
    await page.goto(`${BASE}/record${hash}`);
    for (const input of ["camera", "microphone"]) await page.getByText(says(input)).waitFor();
    await pictures(page, `camera-${hash.slice(1)}`);
  }
  await page.getByText("Your video: only your screen").waitFor();
  await button(page, "Choose a screen").click();
  await page.getByText("Microphone off").waitFor();
  await sleep(1500);
  await button(page, "Stop recording").click();
  await page.getByRole("heading", { name: "Ready to share" }).waitFor();
  await page.goto("about:blank");
  await page.goto(`${BASE}/record#phone`);
  await page.getByText("Recording needs a computer").waitFor();
  await pictures(page, "no-recorder");
  console.log("OK a browser that says no, and one that cannot record");
}

/** The question of the browser is answered only after the screen was chosen. The voice is in the video all the same. */
async function late() {
  const context = await open();
  await clockScreen(context);
  await context.addInitScript(() => {
    if (!navigator.mediaDevices) return;
    const ask = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getUserMedia = async (want) => {
      await new Promise((ok) => setTimeout(ok, 2500));
      return ask(want);
    };
  });
  const page = await context.newPage();
  await begin(page);
  await page.getByLabel("Your camera").waitFor();
  assert.equal(await page.getByText("Microphone off").count(), 0);
  await sleep(1500);
  await button(page, "Stop recording").click();
  await page.waitForURL("**/edit/**");
  const tracks = await page.evaluate(() => new Promise((ok) => {
    indexedDB.open("retake").onsuccess = ({ target: { result } }) =>
      (result.transaction("chunks").objectStore("chunks").getAllKeys().onsuccess = (event) => ok(event.target.result.map(([, track]) => track)));
  }));
  assert.ok(tracks.includes("cam"), "the camera is not in the video");
  console.log("OK a camera that is allowed late is in the video");
}

/** The screen shows the page itself, some frames late: black while the countdown is on it. */
async function countdown() {
  const context = await open();
  await context.addInitScript(() => {
    if (!navigator.mediaDevices) return;
    navigator.mediaDevices.getDisplayMedia = async () => {
      const canvas = Object.assign(document.createElement("canvas"), { width: 640, height: 360 });
      const ctx = canvas.getContext("2d");
      const seen = [];
      setInterval(() => {
        seen.push({ at: performance.now(), counts: Boolean(document.querySelector('[role="timer"][aria-live]')) });
        while (seen.length > 1 && performance.now() - seen[1].at >= 200) seen.shift();
        ctx.fillStyle = seen[0].counts ? "#000" : "#fff";
        ctx.fillRect(0, 0, 640, 360);
        ctx.fillStyle = seen.length % 2 ? "#777" : "#888"; // or no new frame is sent
        ctx.fillRect(0, 0, 8, 8);
      }, 33);
      return canvas.captureStream(30);
    };
  });
  const page = await context.newPage();
  await begin(page);
  await sleep(1500);
  await button(page, "Stop recording").click();
  await page.waitForURL("**/edit/**");
  const light = await page.locator("video").first().evaluate(async (video) => {
    if (video.readyState < 2) await new Promise((ok) => (video.onloadeddata = ok));
    await new Promise((ok) => ((video.onseeked = ok), (video.currentTime = 0.001)));
    const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d");
    ctx.drawImage(video, video.videoWidth / 2, video.videoHeight / 2, 1, 1, 0, 0, 1, 1);
    return ctx.getImageData(0, 0, 1, 1).data[0];
  });
  assert.ok(light > 200, `the countdown is in the first frame: its light is ${light}`);
  console.log("OK the recording starts after the countdown is gone");
}

try {
  for (const check of [countdown, webcam, steps, bar, denied, late]) await check();
} finally {
  await browser.close();
  await cleanUp();
}
