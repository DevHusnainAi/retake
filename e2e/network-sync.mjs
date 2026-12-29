// How close together both videos start each step, from real signed addresses.
import assert from "node:assert/strict";
import { addRecording, addReport, BASE, button, cleanUp, launch, makeUser, PHONE, SHOTS } from "./cloud.mjs";

const { browser, open } = await launch();
try {
  const ann = await makeUser();
  const report = await addReport(ann, "The save button does nothing", 8, [1.5, 3, 5]);
  await addRecording(ann, report.id, "retake", 7, [1, 3.2, 4.5], "still_broken");

  for (const [name, limit] of [["full speed", 0], ["10 Mbit/s, 100 ms", 10]]) {
    const context = await open(PHONE);
    const page = await context.newPage();
    if (limit) {
      const cdp = await context.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions", {
        offline: false, latency: 100, downloadThroughput: (limit * 1e6) / 8, uploadThroughput: (limit * 1e6) / 8,
      });
    }
    await page.goto(`${BASE}/r/${report.token}`);
    await button(page, "Play").waitFor();
    await page.waitForFunction(() =>
      [...document.querySelectorAll("video")].every((v) => v.src.includes("/object/sign/videos/")));
    // For each frame: the wall clock and both video clocks, to find when each side passes a step.
    await page.evaluate(() => {
      window.__log = [];
      const videos = [...document.querySelectorAll("video")];
      const look = () => {
        window.__log.push([performance.now() / 1000, ...videos.map((v) => v.currentTime)]);
        requestAnimationFrame(look);
      };
      look();
    });
    await button(page, "Play").click();
    await button(page, "Play again").waitFor({ timeout: 40_000 });
    const gaps = await page.evaluate((starts) =>
      starts.map((pair) => {
        const [a, b] = pair.map((t, side) => window.__log.find((row) => row[side + 1] > t)[0]);
        return +(a - b).toFixed(3);
      }), [[0.02, 0.02], [1.5, 1], [3, 3.2], [5, 4.5]]);
    console.log(`${name}: seconds between Before and After starting each step:`, gaps);
    assert.ok(gaps.every((gap) => Math.abs(gap) < 0.2), "the two sides start a step too far apart");
    if (!limit) await page.screenshot({ path: `${SHOTS}/dev-retake.png`, fullPage: true });
    await context.close();
  }
} finally {
  await browser.close();
  await cleanUp();
}
