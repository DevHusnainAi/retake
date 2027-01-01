// The one that matters most: a step jumps to the moment it was marked.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { openSync, readSync } from "node:fs";
import { begin, button, clockScreen, dbAll, launch, readClock, saveFile, SHOTS, sleep } from "./helpers.mjs";
import { cleanUp, savedBy, videoUrl } from "./cloud.mjs";

const { browser, context, page } = await launch();
try {
  await clockScreen(context);
  await page.goto("about:blank");
  await begin(page);
  for (const pause of [2500, 1700]) {
    await sleep(pause);
    await button(page, "Mark step").click();
  }
  await sleep(500);
  await button(page, "Pause").click();
  await page.screenshot({ path: `${SHOTS}/paused.png` });
  await sleep(2000);
  await button(page, "Resume").click();
  await sleep(1500);
  await button(page, "Mark step").click();
  await sleep(2000);
  await page.screenshot({ path: `${SHOTS}/recording.png` });
  await button(page, "Stop").click();
  await page.waitForURL("**/edit/**");
  await page.getByLabel("Name of the video").fill("Clock test");
  await sleep(800);
  await page.screenshot({ path: `${SHOTS}/edit.png` });

  const marks = await page.evaluate(() => window.__marks);
  const [draft] = await dbAll(page, "drafts");
  const editUrl = await page.locator("video").first().getAttribute("src");
  const inEdit = await readClock(page, editUrl, draft.steps.map((s) => s.t));
  console.log("edit page error (s):", inEdit.clock.map((c, i) => +(c - marks[i]).toFixed(3)));

  const t0 = Date.now();
  await button(page, "Save video").click();
  await sleep(300);
  await page.screenshot({ path: `${SHOTS}/saving.png` });
  await page.waitForURL("**/report/**", { timeout: 90000 });
  await page.getByText("Clock test").first().waitFor();
  const [rec] = await savedBy(context);
  console.log("save took", (Date.now() - t0) / 1000, "s for", rec.duration.toFixed(2), "s of video");
  const url = await videoUrl(page, rec);

  const steps = await readClock(page, url, rec.steps.map((s) => s.t));
  const errors = steps.clock.map((c, i) => +(c - marks[i]).toFixed(3));
  console.log("exported error at each step (s):", errors);

  // Evenly spread seeks before the pause must move the clock by the same amount.
  const times = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4];
  const seeks = await readClock(page, url, times);
  const drift = seeks.clock.map((c, i) => +(c - steps.clock[0] - (times[i] - rec.steps[0].t)).toFixed(3));
  console.log("exported error between seeks (s):", drift);

  await saveFile(page, url, `${SHOTS}/out.mp4`);
  const probe = execFileSync("ffprobe", ["-v", "error", "-count_packets", "-show_entries",
    "format=duration,size:stream=codec_name,profile,width,height,r_frame_rate,avg_frame_rate,nb_read_packets,sample_rate,start_time,duration",
    "-of", "compact", `${SHOTS}/out.mp4`]).toString();
  console.log(probe);
  const head = Buffer.alloc(64);
  readSync(openSync(`${SHOTS}/out.mp4`), head, 0, 64, 0);
  console.log("moov at byte", head.indexOf("moov"));

  assert(errors.every((e) => Math.abs(e) < 0.1), "a step is off by 0.1 s or more");
  assert(drift.every((e) => Math.abs(e) < 0.1), "a seek is off by 0.1 s or more");
  assert(head.indexOf("moov") > 0, "moov is not at the front");
  assert.match(probe, /codec_name=h264/);
  assert.match(probe, /codec_name=aac/);
  assert.match(probe, /r_frame_rate=24\/1/);
  assert.equal((await dbAll(page, "drafts")).length, 0);
  assert.equal((await dbAll(page, "chunks")).length, 0);
  console.log("OK");
} finally {
  await browser.close();
  await cleanUp();
}
