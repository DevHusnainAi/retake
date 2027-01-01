// The choices people make: a webcam, another tab, no mic, a retake, naming steps, a phone.
import assert from "node:assert/strict";
import { BASE, begin, button, clockScreen, launch, readClock, SHOTS, sleep } from "./helpers.mjs";
import { cleanUp, savedBy, videoUrl } from "./cloud.mjs";

const { browser, context, page } = await launch();
try {
  await clockScreen(context);
  // The fake camera is white on every even second of the same clock, black on odd ones.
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

  await page.goto(`${BASE}/record`);
  await page.getByRole("switch", { name: /Camera/ }).click();
  await sleep(900);
  await page.screenshot({ path: `${SHOTS}/setup.png` });
  await button(page, "Choose a screen and record").click();
  await button(page, "Stop").waitFor({ timeout: 15000 });
  await page.evaluate(() => window.__screen.freeze()); // a still screen under a moving face

  // Another tab in front for a few seconds.
  const front = await context.newPage();
  await front.goto("about:blank");
  await front.bringToFront();
  await sleep(5000);
  await page.bringToFront();
  await sleep(300);
  assert.match(await page.getByRole("timer").innerText(), /0:0[5-7]/, "the timer fell behind");
  await button(page, "Stop").click();
  await page.waitForURL("**/edit/**");
  await page.locator("video").first().waitFor();
  await sleep(500);

  // Naming steps with the keyboard.
  await button(page, "Mark step here").click();
  await page.keyboard.type("Open the cart");
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Play");
  assert.equal(await page.getByLabel("Name of step 1").inputValue(), "Open the cart");
  await button(page, "Mark step here").click();
  const already = page.getByText("There is already a step at this moment.");
  await already.waitFor();
  await page.locator("video").first().evaluate((v) => (v.currentTime = 2.5)); // not our own control
  await already.waitFor({ state: "detached" });
  await page.getByText("0:02.5").first().waitFor();
  await button(page, "Mark step here").click();
  await page.keyboard.type("Press Pay");
  await page.keyboard.press("Enter");
  await button(page, "Play").click();
  await sleep(500);
  await button(page, "Mark step here").click();
  assert.equal(await page.evaluate(() => document.activeElement.textContent), "Mark step here", "focus left the button while playing");
  await button(page, "Pause").click();
  await button(page, "Remove").click();
  await button(page, "Save video").click();
  await page.getByText("Give the video a name first.").waitFor();
  await page.keyboard.type("Pay button does nothing");
  await page.screenshot({ path: `${SHOTS}/edit-cam.png` });
  await button(page, "Save video").click();
  await page.waitForURL("**/report/**", { timeout: 60000 });
  const [bug] = await savedBy(context);
  assert.deepEqual(bug.steps.map((s) => s.label), ["Open the cart", "Press Pay"]);

  // The webcam circle must change colour on the second, in step with the clock on the screen.
  const flips = await page.evaluate(async (src) => {
    const v = Object.assign(document.createElement("video"), { src, muted: true });
    await new Promise((ok) => (v.onloadeddata = ok));
    const c = Object.assign(document.createElement("canvas"), { width: v.videoWidth, height: v.videoHeight });
    const ctx = c.getContext("2d", { willReadFrequently: true });
    const out = [];
    let last;
    for (let t = 0; t < v.duration - 0.05; t += 1 / 24) {
      await new Promise((ok) => ((v.onseeked = ok), (v.currentTime = t + 0.005)));
      ctx.drawImage(v, 0, 0);
      const white = ctx.getImageData(c.height * 0.15, c.height * 0.85, 1, 1).data[0] > 127;
      if (last !== undefined && white !== last) out.push(+t.toFixed(2));
      last = white;
    }
    return out;
  }, await videoUrl(page, bug));
  const clock = await readClock(page, await videoUrl(page, bug), [0.02]);
  console.log("webcam changes at", flips, "expected", (1 - (clock.clock[0] % 1)).toFixed(2), "+ whole seconds");
  const first = 1 - (clock.clock[0] % 1);
  assert(flips.length >= 4, "the webcam froze over a still screen");
  assert(flips.every((t) => Math.abs(((t - first + 0.5) % 1 + 1) % 1 - 0.5) < 0.12), "the webcam is out of step");

  // A retake, with one step marked live and one on the edit page.
  await begin(page, `/report/${bug.report_id}/retake`);
  await sleep(1200);
  await button(page, "Mark: Open the cart").click();
  await sleep(1200);
  await page.screenshot({ path: `${SHOTS}/retake.png` });
  await button(page, "Stop").click();
  await page.waitForURL("**/edit/**");
  await button(page, "Save retake").waitFor();
  await button(page, "Save retake").click();
  await page.getByText("Mark “Press Pay” first.").waitFor();
  await sleep(300);
  await button(page, "Mark: Press Pay").click(); // at 0:00, before step 1
  await page.getByText("This has to come after “Open the cart”").first().waitFor();
  await page.screenshot({ path: `${SHOTS}/edit-retake.png` });
  await page.getByRole("slider", { name: "Position in the recording" }).fill("2");
  await button(page, /^Move to 0:02/).click();
  await button(page, "Save retake").click();
  await page.waitForURL("**/report/**", { timeout: 60000 });
  const retake = (await savedBy(context)).find((r) => r.kind === "retake");
  assert.equal(retake.report_id, bug.report_id);
  assert.deepEqual(retake.steps.map((s) => s.label), bug.steps.map((s) => s.label));
  assert(retake.steps[0].t < retake.steps[1].t);
  await sleep(700);
  await page.screenshot({ path: `${SHOTS}/report.png` });
  console.log("retake saved:", retake.steps.map((s) => `${s.label} ${s.t.toFixed(2)}`));

  // Screen permission denied, mic denied, and a phone.
  await context.addInitScript(() => {
    if (!navigator.mediaDevices) return;
    const no = async () => {
      throw new DOMException("Permission denied", "NotAllowedError");
    };
    if (location.hash === "#phone") navigator.mediaDevices.getDisplayMedia = undefined;
    if (location.hash === "#denied") navigator.mediaDevices.getUserMedia = navigator.mediaDevices.getDisplayMedia = no;
    if (location.hash === "#mic") navigator.mediaDevices.getUserMedia = no;
  });
  await page.goto("about:blank");
  await page.goto(`${BASE}/record#denied`);
  await page.getByText("Your browser is blocking the microphone.").waitFor();
  await button(page, "Choose a screen and record").click();
  await page.getByText("No screen was shared").waitFor();
  await page.screenshot({ path: `${SHOTS}/denied.png` });
  await page.goto("about:blank");
  await page.goto(`${BASE}/record#mic`);
  await page.getByText("Your browser is blocking the microphone.").waitFor();
  await button(page, "Choose a screen and record").click();
  await page.getByText("Microphone off").waitFor({ timeout: 15000 });
  await sleep(1500);
  await button(page, "Stop").click();
  await page.waitForURL("**/edit/**");
  await page.locator("video").first().waitFor();
  await page.goto("about:blank");
  await page.goto(`${BASE}/record#phone`);
  await page.getByText("Recording needs a computer").waitFor();
  console.log("OK");
} finally {
  await browser.close();
  await cleanUp();
}
