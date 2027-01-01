// A bug on its own: its steps, "I changed it" and "Copy for AI". Then before and after in one player: the line with a mouse, the keys and a finger, both videos in step, one sound,
// and side by side when they do not fit on top of each other.
// Start the app first, then run this with the variables of a local Supabase.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { addRecording, addReport, admin, BASE, button, check, cleanUp, launch, makeUser, PHONE, SHOTS } from "./cloud.mjs";

const MARKS = [[1.5, 3, 5], [1, 3.4, 4.6]];
const { browser, open } = await launch();

const openPage = async (context, { token }, count = 2) => {
  const page = await context.newPage();
  await page.goto(`${BASE}/r/${token}`);
  await page.waitForFunction((count) => {
    const videos = [...document.querySelectorAll("video")];
    return videos.length === count && videos.every((v) => v.readyState >= 2);
  }, count);
  return page;
};
/** The whole player is in the window. */
const fits = async (page) => {
  for (const item of await page.locator("video, [class*=controls], [data-steps] button").all()) {
    const { y, height } = await item.boundingBox();
    assert.ok(y >= 0 && y + height <= page.viewportSize().height, "a part of the player is not in the window");
  }
};
const line = (page) => page.getByRole("slider", { name: "Compare before and after" });
const compare = (page) => page.locator("[class*=compare]").first();
const cut = (page) => compare(page).evaluate((box) => parseFloat(getComputedStyle(box).getPropertyValue("--proof-cut")));
const near = async (page, percent) =>
  assert.ok(Math.abs((await cut(page)) - percent) < 1, `the line is at ${await cut(page)}, not ${percent}`);
const times = (page) => page.evaluate(() => [...document.querySelectorAll("video")].map((v) => v.currentTime));
const isPlaying = async (page) => (await button(page, "Pause").count()) === 1;
const heard = (page) => page.evaluate(() => [...document.querySelectorAll("video")].map((v) => !v.muted));

/** How far apart the two are inside their steps. Null while one waits for the other, as it should then. */
async function apart(page) {
  // Read at the same moment.
  const { at, waits } = await page.evaluate(() => ({
    at: [...document.querySelectorAll("video")].map((v) => v.currentTime),
    waits: document.querySelector("[data-waiting=true]") !== null,
  }));
  if (waits) return null;
  // Both from the same step. The player goes on to the next one 0.1 s before its mark: see HOLD in lib/use-side-by-side.ts.
  const step = Math.max(...at.map((t, side) => MARKS[side].findLastIndex((mark) => mark - 0.1 <= t)));
  const [a, b] = at.map((t, side) => t - (MARKS[side][step] ?? 0));
  return Math.abs(a - b);
}

async function mouseAndKeys(report) {
  const page = await openPage(await open({ viewport: { width: 1440, height: 790 } }), report);
  await fits(page);
  await page.evaluate(() => {
    window.__jumps = 0;
    for (const v of document.querySelectorAll("video"))
      for (const e of ["loadstart", "seeking"]) v.addEventListener(e, () => window.__jumps++);
  });

  // Dragging while it plays stops nothing, and both stay in step.
  await near(page, 50);
  await button(page, "Play video").click();
  await page.waitForFunction(() => [...document.querySelectorAll("video")].every((v) => v.currentTime > 0.3));
  const box = await compare(page).boundingBox();
  const at = (percent) => [box.x + (box.width * percent) / 100, box.y + box.height / 2];
  await page.mouse.move(...at(50));
  await page.mouse.down();
  await near(page, 50);
  const gaps = [];
  for (const percent of [70, 30, 90, 10, 60, 35, 80, 40]) {
    await page.mouse.move(...at(percent), { steps: 8 });
    await near(page, percent);
    gaps.push(await apart(page));
    await page.waitForTimeout(350);
  }
  await page.mouse.up();
  await near(page, 40);
  assert.ok(await isPlaying(page), `dragging stopped it at ${await times(page)}`);
  assert.equal(await page.evaluate(() => window.__jumps), 0, "a video loaded again or jumped");
  const measured = gaps.filter((gap) => gap !== null);
  assert.ok(measured.length >= 3, "the two were hardly ever in step");
  assert.ok(Math.max(...measured) < 0.15, `the two are apart: ${measured}`);

  // A press that is not a drag plays and pauses, and the line stays.
  await page.mouse.click(...at(75));
  await button(page, "Play").waitFor();
  await near(page, 40);
  console.log("OK the mouse moves the line while both play in step, and a press pauses");

  await line(page).focus();
  const key = async (name, percent) => {
    await page.keyboard.press(name);
    await near(page, percent);
  };
  await key("Home", 0);
  await page.getByRole("button", { name: "Sound from Before" }).waitFor({ state: "hidden" });
  await key("ArrowRight", 2);
  await key("End", 100);
  await page.getByRole("button", { name: "Sound from After" }).waitFor({ state: "hidden" });
  await key("ArrowLeft", 98);
  assert.equal(await line(page).getAttribute("aria-valuetext"), "98% before, 2% after");
  const before = await times(page);
  await page.keyboard.press("Space");
  await button(page, "Pause").waitFor();
  await page.keyboard.press("Space");
  await button(page, "Play").waitFor();
  assert.ok((await times(page))[1] > before[1], "the space key did not play");
  console.log("OK the keys move the line, and space plays");

  await key("Home", 0);
  await key("PageUp", 10);
  await key("PageUp", 20);
  assert.deepEqual(await heard(page), [false, true]);
  await button(page, "Sound from Before").click();
  assert.deepEqual(await heard(page), [true, false]);
  await button(page, "Sound").click();
  assert.deepEqual(await heard(page), [false, false]);
  await button(page, "Sound").click();
  assert.deepEqual(await heard(page), [false, true]);

  await button(page, "Speed 1×").click();
  await button(page, "1.25×").click();
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll("video")].map((v) => v.playbackRate)), [1.25, 1.25]);
  await page.locator("[data-steps] button").nth(2).click();
  await page.waitForFunction(() => [...document.querySelectorAll("video")].every((v) => !v.seeking));
  (await times(page)).forEach((t, side) => assert.ok(Math.abs(t - MARKS[side][2]) < 0.1, `step 3 is at ${t}`));
  assert.match(await page.locator("[data-steps] [aria-current=step]").textContent(), /Step number 3/);
  console.log("OK one sound at a time, the speed and the steps are for both");

  await fixIt(page, report);
  console.log("OK I changed it");
}

async function fixIt(page, report) {
  await button(page, "I changed it").click();
  await page.getByText("Changed", { exact: true }).waitFor();
  assert.equal(await button(page, "I changed it").count(), 0);
  // It shows before it is saved.
  const isSaved = async () =>
    check(await admin.from("reports").select("fix_claimed_at").eq("id", report.id).single()).fix_claimed_at !== null;
  for (let tries = 0; !(await isSaved()); tries++) {
    assert.ok(tries < 20, "the press was not saved");
    await page.waitForTimeout(250);
  }
}

/** Before there is a retake. */
async function bugAlone(report, plain) {
  const context = await open({ viewport: { width: 1440, height: 790 }, permissions: ["clipboard-read", "clipboard-write"] });
  const page = await openPage(context, report, 1);
  await fits(page);
  await page.locator("[data-steps]").waitFor();
  assert.equal(await page.getByText("Waiting", { exact: true }).count(), 0, "it says Waiting");
  await page.locator("[data-steps] button").nth(1).click();
  await page.waitForFunction(() => !document.querySelector("video").seeking);
  const [time] = await times(page);
  assert.ok(Math.abs(time - MARKS[0][1]) < 0.1, `step 2 is at ${time}`);
  assert.match(await page.locator("[data-steps] [aria-current=step]").textContent(), /Step number 2/);
  await button(page, "Copy for AI").click();
  await button(page, "Copied").waitFor();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /Status: Open[^]*2\. 0:03 Step number 2/);
  await fixIt(page, report);
  await page.reload();
  await page.getByText("Changed", { exact: true }).waitFor();

  const clean = await openPage(context, plain, 1);
  assert.equal(await clean.locator("[data-steps]").count(), 0);
  for (const name of ["I changed it", "Copy for AI"]) assert.equal(await button(clean, name).count(), 0, name);
  assert.equal(await clean.getByText("Waiting", { exact: true }).count(), 0);
  await context.close();
  console.log("OK a bug on its own has its steps, I changed it and Copy for AI, and a plain video has none of them");
}

async function finger(report) {
  const page = await openPage(await open({ ...PHONE, viewport: { width: 390, height: 600 } }), report);
  const cdp = await page.context().newCDPSession(page);
  const swipe = async (right, down) => {
    const box = await compare(page).boundingBox();
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    const touch = (type, part) => cdp.send("Input.dispatchTouchEvent", {
      type, touchPoints: type === "touchEnd" ? [] : [{ x: x + right * part, y: y + down * part }],
    });
    await touch("touchStart", 0);
    for (let step = 1; step <= 10; step++) {
      await touch("touchMove", step / 10);
      await page.waitForTimeout(16);
    }
    await touch("touchEnd");
    await page.waitForTimeout(300);
  };
  await swipe(5, -150);
  assert.ok((await page.evaluate(() => scrollY)) > 60, "the videos stop the page from scrolling");
  await near(page, 50);
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  // The line moves as far as the finger, so by its share of the width of the video.
  const left = 50 - (120 / (await compare(page).boundingBox()).width) * 100;
  await swipe(-120, 10);
  assert.ok(Math.abs((await cut(page)) - left) < 3, `a finger moved the line to ${await cut(page)}`);
  assert.equal(await isPlaying(page), false, "a drag played the video");
  const box = await compare(page).boundingBox();
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await button(page, "Pause").waitFor();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "the page scrolls sideways");
  await page.screenshot({ path: `${SHOTS}/player-phone.png` });
  console.log("OK a finger moves the line sideways, scrolls the page up and down, and a tap plays");
}

/** Without the line, and both videos completely to see. */
async function sideBySide(report, why) {
  for (const options of [{ viewport: { width: 1440, height: 790 } }, PHONE]) {
    const context = await open(options);
    const page = await openPage(context, report);
    await line(page).waitFor({ state: "detached" });
    const [a, b] = await Promise.all([0, 1].map((i) => page.locator("video").nth(i).boundingBox()));
    if (options === PHONE) assert.ok(b.y >= a.y + a.height - 4, "they are not below each other");
    else assert.ok(b.x >= a.x + a.width - 8, "they are not beside each other");
    await button(page, "Play").click();
    await page.waitForFunction(() => [...document.querySelectorAll("video")].every((v) => v.currentTime > 0.3));
    await context.close();
  }
  console.log(`OK side by side: ${why}`);
}

/** Someone goes to a step while the second video is still on its way: its still picture stays until then. */
async function slow({ bug, retake, ...report }) {
  const still = execFileSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "testsrc2=s=1280x720", "-frames:v", "1", "-f", "mjpeg", "-"]);
  for (const { path } of [bug, retake])
    check(await admin.storage.from("videos").upload(`${path}.jpg`, still, { contentType: "image/jpeg" }));
  const page = await (await open()).newPage();
  let release;
  const gate = new Promise((ok) => (release = ok));
  await page.route(new RegExp(`${retake.path}\\?`), async (route) => {
    await gate;
    return route.continue();
  });
  await page.goto(`${BASE}/r/${report.token}`);
  await page.waitForFunction(() => document.querySelector("video").readyState >= 2);
  const stills = page.locator("[class*=compare] img");
  assert.equal(await stills.count(), 2);
  await page.locator("[data-steps] button").nth(1).click();
  await page.waitForFunction(() => document.querySelector("video").currentTime > 1);
  assert.equal(await page.locator("[class*=after] img").count(), 1, "After is black while its video loads");
  await page.screenshot({ path: `${SHOTS}/player-slow.png` });
  release();
  await page.waitForFunction(() => [...document.querySelectorAll("video")].every((v) => v.readyState >= 2 && v.currentTime > 0.9));
  assert.equal(await stills.count(), 0, "a still covers the video");
  await page.close();
  console.log("OK a still picture stays until its video is there");
}

try {
  const user = await makeUser();
  const pair = async (times) => {
    const report = await addReport(user, "The save button does nothing", 8, MARKS[0]);
    return { ...report, retake: await addRecording(user, report.id, "retake", 7, times, "still_broken") };
  };
  const [first, second, steps, shape, late] = await Promise.all([MARKS[1], MARKS[1], MARKS[1].slice(0, 2), MARKS[1], MARKS[1]].map(pair));
  const tall = `${SHOTS}/tall.mp4`;
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=390x844:r=24:d=7", "-pix_fmt", "yuv420p", "-movflags", "+faststart", tall]);
  check(await admin.storage.from("videos").upload(shape.retake.path, readFileSync(tall), { contentType: "video/mp4", upsert: true }));

  const title = "The save button does nothing";
  await bugAlone(await addReport(user, title, 8, MARKS[0]), await addReport(user, title, 8, []));
  await mouseAndKeys(first);
  await finger(second);
  await slow(late);
  await sideBySide(steps, "the retake has other steps");
  await sideBySide(shape, "a wide video and a tall one");
} finally {
  await browser.close();
  await cleanUp();
}
