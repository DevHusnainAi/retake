// Choosing a camera and a microphone: only with more than one, remembered, one that is gone, and plugging in and out.
// The browser has made-up devices here. Start the app first, then: node --env-file=.env.local e2e/devices.mjs
import assert from "node:assert/strict";
import { cleanUp, launch, BASE } from "./cloud.mjs";
import { button, clockScreen, pictures, sleep } from "./helpers.mjs";

/** Devices that the test plugs in and out. Each camera has its own color, and its id in the settings of its track. */
const plugs = () => {
  if (!navigator.mediaDevices) return; // about:blank
  let list = JSON.parse(sessionStorage.plugged ?? "null") ?? [
    ["audioinput", "m1", "Built-in microphone"], ["audioinput", "m2", "Desk microphone with a very long name (046d:0825)"],
    ["videoinput", "c1", "Built-in camera"], ["videoinput", "c2", "Desk camera"],
  ];
  const open = new Map();
  let allowed = false;
  window.__asked = [];
  const media = navigator.mediaDevices;
  media.enumerateDevices = async () => [
    ...(allowed ? [{ kind: "audioinput", deviceId: "default", groupId: "gm1", label: "Default" }] : []),
    ...list.map(([kind, id, label]) => ({ kind, deviceId: allowed ? id : "", groupId: `g${id}`, label: allowed ? label : "" })),
  ];
  media.getUserMedia = async ({ audio, video }) => {
    const kind = video ? "videoinput" : "audioinput";
    const wanted = (video || audio).deviceId?.exact;
    window.__asked.push(wanted ?? `any ${kind}`);
    const ones = list.filter((one) => one[0] === kind);
    if (!ones.length) throw new DOMException("none", "NotFoundError");
    const one = wanted ? ones.find((one) => one[1] === wanted) : ones[0];
    if (!one) throw new DOMException("gone", "OverconstrainedError");
    allowed = true;
    let stream;
    if (video) {
      const canvas = Object.assign(document.createElement("canvas"), { width: 640, height: 480 });
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = one[1] === "c1" ? "#3a6ea5" : "#a5573a";
      setInterval(() => ctx.fillRect(0, 0, 640, 480), 100);
      stream = canvas.captureStream(24);
    } else {
      const audioContext = new AudioContext();
      const end = audioContext.createMediaStreamDestination();
      audioContext.createOscillator().connect(end);
      stream = end.stream;
    }
    const [track] = stream.getTracks();
    track.getSettings = () => ({ deviceId: wanted ?? (video ? one[1] : "default"), groupId: `g${one[1]}` });
    open.set(track, one[1]);
    return stream;
  };
  window.__plug = (next) => {
    list = next(list);
    sessionStorage.plugged = JSON.stringify(list);
    for (const [track, id] of open) {
      if (track.readyState === "live" && !list.some((one) => one[1] === id)) {
        track.stop();
        track.onended?.();
      }
    }
    media.dispatchEvent(new Event("devicechange"));
  };
};
const { browser, open } = await launch();
try {
  const context = await open({ viewport: { width: 1440, height: 900 } });
  await context.addInitScript(plugs);
  await clockScreen(context);
  const page = await context.newPage();
  const go = async () => {
    await page.goto(`${BASE}/record`);
    await page.getByLabel("Your camera").waitFor();
  };
  const unplug = (id) => page.evaluate((id) => window.__plug((list) => list.filter((one) => one[1] !== id)), id);
  const plug = (...one) => page.evaluate((one) => window.__plug((list) => [...list, one]), one);
  const uses = (label, name) => button(page, `${label}: ${name}`).waitFor();
  const choose = async (label, name) => {
    await button(page, new RegExp(`^${label}: `)).click();
    await page.locator("[popover]:popover-open").getByRole("button", { name }).click();
  };

  await go();
  await uses("Camera", "Built-in camera");
  await uses("Microphone", "Built-in microphone");
  await choose("Camera", "Desk camera");
  await uses("Camera", "Desk camera");
  await choose("Microphone", "Desk microphone");
  await uses("Microphone", "Desk microphone");
  await button(page, /^Microphone: /).click();
  await pictures(page, "devices-menu");
  await page.setViewportSize({ width: 1440, height: 900 });
  assert.equal(await page.locator("[popover]:popover-open").getByRole("button").count(), 2, "the default is listed twice");
  await page.keyboard.press("Escape");
  await go();
  await uses("Camera", "Desk camera");
  await uses("Microphone", "Desk microphone");
  assert.deepEqual((await page.evaluate(() => window.__asked)).toSorted(), ["c2", "m2"], "it opened another one first");
  console.log("OK the choice is remembered, and only that one is opened");

  // Gone while the page is open, and back.
  await unplug("c2");
  await page.getByRole("alert").filter({ hasText: "Your camera is not connected. This is another one." }).waitFor();
  assert.equal(await button(page, /^Camera: /).count(), 0, "a menu for one camera");
  await pictures(page, "devices-gone");
  await page.setViewportSize({ width: 1440, height: 900 });
  await plug("videoinput", "c2", "Desk camera");
  await uses("Camera", "Desk camera");
  assert.equal(await page.getByText("is not connected").count(), 0);
  // Gone before the page opens.
  await unplug("m2");
  await go();
  await page.getByText("Your microphone is not connected. This is another one.").waitFor();
  await unplug("m1");
  await page.getByText("No microphone found.").waitFor();
  assert.equal(await page.getByRole("switch", { name: "Microphone" }).getAttribute("aria-checked"), "false");
  await plug("audioinput", "m1", "Built-in microphone");
  await page.getByRole("switch", { name: "Microphone" }).click();
  await page.getByRole("switch", { name: "Microphone", checked: true }).waitFor();
  await page.getByText("Allow it in your browser").waitFor({ state: "hidden" });
  console.log("OK a device that is gone: another one, in words, and it comes back");

  // While it records nothing else is opened.
  await button(page, "Choose a screen").click();
  await button(page, "Stop recording").waitFor();
  await sleep(800);
  const asked = await page.evaluate(() => window.__asked.length);
  await unplug("c2");
  await page.getByText("The camera stopped. Your recording goes on without it.").first().waitFor();
  await sleep(300);
  assert.equal(await page.evaluate(() => window.__asked.length), asked, "another camera was opened in the recording");
  await button(page, "Stop recording").click();
  await page.waitForURL("**/edit/**");
  console.log("OK a recording goes on without a camera that is gone");
} finally {
  await browser.close();
  await cleanUp();
}
