// The example on the home page: plays by itself, repeats, stops when someone takes over, and what is
// there without it. Start the app first, then: node --env-file=.env.local e2e/home.mjs
import assert from "node:assert/strict";
import { EXAMPLE, REST } from "../lib/example.ts";
import { addReport, admin, BASE, button, check, cleanUp, launch, makeUser, PHONE, SHOTS, signIn } from "./cloud.mjs";
import { begin, clockScreen, sleep } from "./helpers.mjs";

const example = check(await admin.from("reports").select("recordings(steps)").eq("share_token", EXAMPLE)
  .order("created_at", { referencedTable: "recordings" }).single());
const names = example.recordings[0].steps.map((s) => s.label);
const marks = [example.recordings[0], example.recordings.at(-1)].map((r) => r.steps.map((s) => s.t));

const { browser, open } = await launch();
const videos = (page) => page.evaluate(() =>
  [...document.querySelectorAll(".stage video")].map((v) => ({ t: v.currentTime, muted: v.muted, paused: v.paused })));
const past = (page, t) => page.waitForFunction((t) =>
  [...document.querySelectorAll(".stage video")].every((v) => v.currentTime > t), t, { timeout: 20_000 });
const record = (page) => page.getByRole("link", { name: "Record a bug" }).first();
/** Everything that matches is completely in the window. */
const fits = async (page, selector) => {
  const { height } = page.viewportSize();
  for (const item of await page.locator(selector).all()) {
    const box = await item.boundingBox();
    assert.ok(box.y >= 0 && box.y + box.height <= height, `${selector} is cut off: ${JSON.stringify(box)}`);
  }
};
const home = async (options, before) => {
  const context = await open(options);
  const page = await context.newPage();
  // How much the page moves while it loads.
  await page.addInitScript(() => {
    window.__shift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) window.__shift += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  await before?.(page, context);
  await page.goto(BASE);
  return { context, page };
};

try {
  for (const [name, options] of [
    ["1440x900", { viewport: { width: 1440, height: 900 } }],
    ["1440x760", { viewport: { width: 1440, height: 760 } }],
    ["390x664", { ...PHONE, viewport: { width: 390, height: 664 } }],
  ]) {
    const { context, page } = await home(options, (page) =>
      // Phones do not have this, and a small window on a computer does.
      options.isMobile && page.addInitScript(() => delete MediaDevices.prototype.getDisplayMedia));
    await past(page, 0.1);
    assert.ok((await videos(page)).every((v) => v.muted), "the videos are not muted");
    const box = await record(page).boundingBox();
    assert.ok(box.y >= 0 && box.y + box.height <= options.viewport.height, "the button needs scrolling");
    assert.equal(await page.locator(".btn-primary:visible").count(), 2); // and the same one at the end
    const top = await page.locator(".stage").boundingBox();
    assert.ok(top.y < options.viewport.height * 0.7, "the stage starts too low");
    if (options.isMobile) await fits(page, ".stage video");
    // Where both videos are on the first frame of each step. By name, because on a slow computer the
    // first step can be on its way already. Then it comes again in the next round.
    const starts = await page.evaluate((names) => new Promise((ok) => {
      const [a, b] = document.querySelectorAll(".stage video");
      const now = () => names.findIndex((name) =>
        document.querySelector("li [aria-current=step]")?.textContent.includes(name));
      let step = now();
      const starts = [];
      const look = () => {
        if (now() !== step) {
          step = now();
          if (step >= 0) starts[step] = [a.currentTime, b.currentTime];
        }
        if (names.every((_, i) => starts[i])) return ok(starts);
        requestAnimationFrame(look);
      };
      look();
    }), names);
    await page.screenshot({ path: `${SHOTS}/home-${name}.png` });
    const shift = await page.evaluate(() => window.__shift);
    assert.ok(shift < 0.01, `the page moved while loading: ${shift}`);
    const gaps = starts.map(([a, b], i) => +(a - marks[0][i] - (b - marks[1][i])).toFixed(3));
    assert.ok(gaps.every((gap) => Math.abs(gap) <= 0.1), `too far apart: ${gaps}`);
    console.log(`OK ${name} plays by itself, muted. Seconds between both sides at each step:`, ...gaps);

    if (name === "1440x760") {
      await button(page, "Play again").waitFor({ timeout: 20_000 });
      const ended = Date.now();
      await page.screenshot({ path: `${SHOTS}/home-end.png` });
      await button(page, "Pause").waitFor({ timeout: 8000 });
      const rest = (Date.now() - ended) / 1000;
      assert.ok(Math.abs(rest - REST) < 0.6, `rested ${rest} s`);
      await past(page, 0.5);
      // Someone takes over near the end: it plays out and stays there.
      const bar = page.locator("[data-timeline] > div").last();
      await bar.click({ position: { x: (await bar.boundingBox()).width * 0.8, y: 5 } });
      await button(page, "Play again").waitFor({ timeout: 10_000 });
      await sleep(REST * 1000 + 700);
      assert.equal(await button(page, "Play again").count(), 1, "it started again after a jump");
      console.log(`OK starts again after ${rest.toFixed(1)} s, and not after a jump`);
    } else if (name === "1440x900") {
      // A hidden tab pauses, and it goes on when the tab is back.
      const hide = (hidden) => page.evaluate((hidden) => {
        Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
        document.dispatchEvent(new Event("visibilitychange"));
      }, hidden);
      await hide(true);
      await button(page, "Play").waitFor();
      await hide(false);
      await button(page, "Pause").click();
      await hide(true);
      await hide(false);
      await sleep(300);
      assert.ok((await videos(page)).every((v) => v.paused), "it went on after being paused");
      await record(page).click();
      await page.waitForURL("**/record");
      await button(page, "Choose a screen and record").waitFor();
      console.log("OK pauses in a hidden tab, stays paused, and Record a bug opens the recorder");
    } else {
      await record(page).click();
      await page.getByRole("heading", { name: "Recording needs a computer" }).waitFor();
      console.log("OK a phone hears that recording needs a computer");
    }
    await context.close();
  }

  // The player itself: how large the videos are, and one of them large.
  for (const [width, height, least] of [[1440, 900, 660], [1920, 1080, 895], [390, 664, 350]]) {
    const phone = width < 500;
    const context = await open({ ...(phone && PHONE), viewport: { width, height } });
    const page = await context.newPage();
    await page.goto(`${BASE}/r/${EXAMPLE}`);
    await page.waitForFunction(() => [...document.querySelectorAll(".stage video")].every((v) => v.readyState >= 2));
    const sizes = () => page.locator(".stage video").evaluateAll((all) => all.map((v) => v.getBoundingClientRect().toJSON()));
    const small = await sizes();
    assert.equal(small[0].width, small[1].width);
    assert.ok(small[0].width >= least, `the videos are only ${small[0].width} px wide`);
    await fits(page, "video, button");
    const edge = async (selector) => (await page.locator(selector).first().boundingBox()).x;
    if (!phone) assert.equal(await edge("header svg"), await edge(".stage"));

    await page.evaluate(() => {
      window.__loads = 0;
      window.__same = [...document.querySelectorAll(".stage video")];
      for (const v of window.__same) for (const e of ["loadstart", "seeking"]) v.addEventListener(e, () => window.__loads++);
    });
    await button(page, "Play").click();
    await past(page, 0.9);
    const together = async () => {
      const [a, b] = await videos(page);
      const inStep = [a.t - marks[0].findLast((t) => t <= a.t), b.t - marks[1].findLast((t) => t <= b.t)];
      assert.ok(Math.abs(inStep[0] - inStep[1]) < 0.15, `the sides are apart: ${inStep}`);
    };
    const large = button(page, "After large");
    const isLarge = (is) => page.locator(".player[data-large]").waitFor({ state: is ? "visible" : "detached" });
    const scroll = await page.evaluate(() => document.documentElement.scrollHeight);
    if (phone) await page.locator(".stage video").last().tap();
    else await page.locator(".stage video").last().click();
    await isLarge(true);
    const after = (await sizes())[1];
    assert.ok(Math.max(after.width, after.height) > small[1].width * 1.3, `large is only ${after.width} px`);
    assert.ok(after.y >= 0 && after.x >= 0 && after.right <= width && after.bottom <= height, "large is cut off");
    await together();
    await page.screenshot({ path: `${SHOTS}/large-${width}.png` });
    await fits(page, ".player button:text-is('Pause')");
    await page.keyboard.press("Escape");
    await isLarge(false);
    assert.deepEqual(await sizes(), small, "the page moved");
    assert.equal(await page.evaluate(() => document.documentElement.scrollHeight), scroll);
    await large.focus();
    await page.keyboard.press("Enter");
    await isLarge(true);
    // Only the player can be reached.
    assert.equal(await page.locator("header").evaluate((e) => e.closest("[inert]") !== null), true);
    await page.keyboard.press("Enter");
    await isLarge(false);
    await together();
    // On a slow computer it may have played to its end by now, which says "Play again".
    assert.equal(await button(page, "Play").count(), 0, "it stopped playing");
    const { loads, same } = await page.evaluate(() => ({
      loads: window.__loads,
      same: [...document.querySelectorAll(".stage video")].every((v, i) => v === window.__same[i]),
    }));
    assert.ok(same && loads === 0, `a video loaded or jumped: ${loads}`);
    console.log(`OK ${width}x${height} videos ${Math.round(small[0].width)} px, large ${Math.round(Math.max(after.width, after.height))} px, played on`);
    await context.close();
  }
  {
    const { context, page } = await home({ reducedMotion: "reduce" });
    await page.waitForFunction(() => [...document.querySelectorAll(".stage video")].every((v) => v.readyState >= 2));
    await sleep(1000);
    assert.ok((await videos(page)).every((v) => v.paused && v.t < 0.1), "it plays with reduced motion");
    await button(page, "Play").click();
    await past(page, 0.5);
    console.log("OK reduced motion waits for a press");
    await context.close();
  }
  {
    const { context, page } = await home({}, async (page, context) => {
      const cdp = await context.newCDPSession(page);
      await cdp.send("Network.enable");
      await cdp.send("Network.emulateNetworkConditions",
        { offline: false, latency: 400, downloadThroughput: 50_000, uploadThroughput: 50_000 });
    });
    const started = Date.now();
    await record(page).waitFor();
    await page.waitForFunction(() => performance.getEntriesByType("resource")
      .filter((r) => r.name.includes("/example/") && r.responseEnd).length === 2);
    await page.screenshot({ path: `${SHOTS}/home-slow.png` });
    const pictures = Date.now() - started;
    assert.ok((await videos(page)).every((v) => v.t < 0.1));
    await past(page, 0.3);
    const shift = await page.evaluate(() => window.__shift);
    assert.ok(shift < 0.01, `the page moved while loading: ${shift}`);
    console.log(`OK 400 kbit/s: pictures ${pictures} ms after the page, playing after ${Date.now() - started} ms, nothing moved`);
    await context.close();
  }
  {
    const { context, page } = await home({}, (page) => page.route("**/object/sign/**", (route) => route.abort()));
    await page.getByRole("heading", { name: "Prove it’s fixed." }).waitFor();
    await page.locator(".stage video").first().waitFor({ state: "detached" });
    await page.screenshot({ path: `${SHOTS}/home-failed.png` });
    await record(page).click();
    await page.waitForURL("**/record");
    console.log("OK without the videos there is a picture and the same button");
    await context.close();
  }
  for (const reducedMotion of ["no-preference", "reduce"]) {
    const { context, page } = await home({ reducedMotion });
    const loaded = [];
    page.on("request", (request) => request.url().endsWith(".mp4") && loaded.push(request.url()));
    // The page that waits for the example has the same clips, and is gone when it is there.
    await page.waitForFunction(() =>
      document.querySelector(".stage video") && document.querySelectorAll("figure").length === 3);
    assert.deepEqual(loaded, [], "a clip loads before it is near");
    for (const name of ["record", "fix", "check"]) {
      const clip = page.locator("figure").filter({ has: page.locator(`video[src="/home/${name}.mp4"]`) });
      const video = clip.locator("video");
      const paused = () => video.evaluate((v) => v.paused);
      const box = () => video.evaluate((v) => v.getBoundingClientRect().height);
      const height = await box();
      await video.evaluate((v) => v.scrollIntoView({ block: "center" }));
      if (reducedMotion === "reduce") {
        await sleep(600);
        assert.ok(await paused(), `${name} plays with reduced motion`);
        await clip.getByRole("button", { name: "Play this clip" }).click();
      }
      await page.waitForFunction((v) => v.currentTime > 0.2, await video.elementHandle());
      assert.ok(Math.abs((await box()) - height) < 1, `${name} changes its height`);
      await clip.getByRole("button", { name: "Pause this clip" }).click();
      assert.ok(await paused());
      // Paused by someone: it stays so when it comes back into view.
      await page.evaluate(() => scrollTo(0, 0));
      await sleep(200);
      await video.evaluate((v) => v.scrollIntoView({ block: "center" }));
      await sleep(400);
      assert.ok(await paused(), `${name} plays again by itself`);
    }
    assert.ok((await page.evaluate(() => window.__shift)) < 0.01);
    console.log("OK the clips load when near, play in view, and can be paused, motion:", reducedMotion);
    await context.close();
  }
  {
    const context = await open();
    await clockScreen(context);
    const page = await context.newPage();
    await begin(page);
    await sleep(1200);
    await button(page, "Stop").click();
    await page.waitForURL("**/edit/**");
    await page.goto(BASE);
    await page.getByRole("link", { name: "Continue" }).waitFor();
    await past(page, 0.1);
    await page.screenshot({ path: `${SHOTS}/home-unfinished.png` });
    await button(page, "Delete").click();
    await button(page, "Yes, delete").click();
    await page.getByRole("link", { name: "Continue" }).waitFor({ state: "detached" });
    console.log("OK an unfinished recording is above the example, and can be deleted");
    await context.close();
  }
  {
    const user = await makeUser();
    await addReport(user, "The save button does nothing");
    const context = await open();
    await signIn(context, user);
    const page = await context.newPage();
    await page.goto(BASE);
    await page.getByRole("heading", { name: "All bugs" }).waitFor();
    assert.equal(await page.locator(".stage video").count(), 0);
    console.log("OK someone with a report sees the library");
    await context.close();
  }
} finally {
  await browser.close();
  await cleanUp();
}
