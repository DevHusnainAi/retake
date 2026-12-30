// The home page of someone without bugs: its links, views, step player, questions, keyboard and sizes, and an
// unfinished recording on it. Start the app first, then: node --env-file=.env.local e2e/home.mjs
import assert from "node:assert/strict";
import { EXAMPLE } from "../lib/example.ts";
import { addReport, BASE, button, cleanUp, launch, makeAnonymous, makeUser, PHONE, SHOTS, signIn } from "./cloud.mjs";
import { begin, clockScreen, sleep } from "./helpers.mjs";

const { browser, open } = await launch();
/** The home page, with everything that goes wrong on it written down. */
const home = async (options, before) => {
  const context = await open(options);
  const page = await context.newPage();
  const problems = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && problems.push(m.text()));
  await page.addInitScript(() => {
    window.__shift = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) window.__shift += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  await before?.(page, context);
  await page.goto(BASE);
  await page.getByRole("heading", { name: "Prove it’s fixed." }).waitFor();
  const close = async () => {
    assert.deepEqual(problems, [], "the console has something to say");
    await context.close();
  };
  return { context, page, close };
};
const main = (page) => page.locator("main");
const clip = (page, name, nth = 0) => page.locator(`video[src="/landing/${name}.mp4"]`).nth(nth);
const state = (video) => video.evaluate((v) => ({ t: v.currentTime, paused: v.paused, muted: v.muted }));
const until = (video, what) => video.evaluate((v, what) => new Promise((ok, no) => {
  const end = Date.now() + 15_000;
  (function look() {
    if (what === "playing" ? !v.paused && v.currentTime > 0.1 : v.paused) return ok();
    if (Date.now() > end) return no(new Error(`${v.src} is not ${what}`));
    requestAnimationFrame(look);
  })();
}), what);

/** No sideways scroll, nothing jumps, and what is below the first screen loads when it is near. */
const size = ([width, height]) => async () => {
  const loaded = [];
  const { page, close } = await home({ ...(width < 500 && PHONE), viewport: { width, height } }, (page) =>
    page.on("request", (r) => r.url().includes("/landing/") && loaded.push(r.url().split("/").at(-1))));
  await until(clip(page, "fixed"), "playing");
  assert.ok((await state(clip(page, "fixed"))).muted, "it has sound");
  for (const late of ["after.mp4", "said.webp", "replies.webp"]) assert.ok(!loaded.includes(late), `${late} came early`);
  await page.screenshot({ path: `${SHOTS}/home-${width}.png` });
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < total; y += height / 2) {
    await page.evaluate((top) => scrollTo({ top, behavior: "instant" }), y);
    await sleep(80);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, `it scrolls sideways at ${y}`);
  }
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth));
  assert.ok(loaded.includes("after.mp4") && loaded.includes("said.webp"));
  assert.equal(await page.evaluate(() => document.documentElement.scrollHeight), total, "late pictures moved the page");
  const shift = await page.evaluate(() => window.__shift);
  assert.ok(shift < 0.01, `the page moved: ${shift}`);
  assert.deepEqual(await page.locator("[class*=reveal]").evaluateAll((all) =>
    all.filter((e) => getComputedStyle(e).opacity === "0").map((e) => e.textContent)), [], "never shown");
  console.log(`OK ${width} wide: no sideways scroll, nothing jumps, late things come late`);
  await close();
};

async function links() {
  const { page, close } = await home();
  await page.waitForFunction(() => document.title === "Retake: show the bug, prove it's fixed");
  const record = page.getByRole("link", { name: "Record a bug" });
  assert.deepEqual(await record.evaluateAll((all) => all.map((a) => a.getAttribute("href"))), Array(4).fill("/record"));
  for (const [link, path, there] of [
    [page.locator("header").getByRole("link", { name: "Sign in" }), "/sign-in", page.getByLabel("Email")],
    [main(page).getByRole("link", { name: "Record a bug" }).first(), "/record", button(page, "Choose a screen and record")],
    [page.getByRole("link", { name: "Open an example" }), `/r/${EXAMPLE}`, page.locator("video").first()],
  ]) {
    await link.click();
    await page.waitForURL(`**${path}`);
    await there.first().waitFor();
    // Nothing of the home page stays behind.
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), "auto");
    await page.goBack();
    await page.getByRole("heading", { name: "Prove it’s fixed." }).waitFor();
  }
  for (const [name, id] of [["How it works", "how"], ["Features", "features"], ["Compare", "compare"], ["Questions", "questions"]]) {
    await page.locator("header").getByRole("link", { name }).click();
    await page.locator("header a[aria-current]", { hasText: name }).waitFor();
    await page.waitForFunction((id) => {
      const { top } = document.getElementById(id).getBoundingClientRect();
      return top > 0 && top < 120;
    }, id);
  }
  console.log("OK links go inside the app, and the top follows the sections");
  await close();
}

async function views() {
  const { page, close } = await home();
  const [proof, recording] = [clip(page, "fixed"), clip(page, "record")];
  const on = (name) => page.locator("button[aria-pressed=true]", { has: page.getByText(name) }).waitFor();
  await until(proof, "playing");
  await button(page, "Pause").click();
  await until(proof, "paused");
  await button(page, "Play").click();
  await until(proof, "playing");
  await button(page, "Next view").click();
  await on("Recording");
  await page.getByText("Mark each step while it happens.").waitFor();
  await until(recording, "playing");
  await until(proof, "paused");
  await button(page, "Library").click();
  await page.getByRole("img", { name: "The library: six bugs" }).waitFor();
  assert.equal(await button(page, "Pause").count(), 0, "a picture has a pause button");
  await until(recording, "paused");
  await button(page, "Previous view").click();
  await on("Recording");
  await button(page, "Pause").click();
  await button(page, "The proof").click();
  await button(page, "Previous view").click();
  await on("On a phone");
  await button(page, "Next view").click();
  await sleep(300);
  assert.ok((await state(proof)).paused, "it went on after being paused");
  await button(page, "Play").click();
  await until(proof, "playing");
  await page.evaluate(() => scrollTo({ top: 4000, behavior: "instant" }));
  await until(proof, "paused");
  console.log("OK views: next, back, pictures, pause stays paused, and it stops out of sight");
  await close();
}

async function steps() {
  const { page, close } = await home();
  const [before, after] = [clip(page, "before"), clip(page, "after")];
  const step = (name) => page.locator("#how button", { hasText: name });
  await page.locator("#how button").first().scrollIntoViewIfNeeded();
  await until(before, "playing");
  // Before is faster in the second step, so it waits there, and After never leaves it behind.
  await page.getByText("Waiting for After").and(page.locator("[class*=on]")).waitFor();
  const held = await state(before);
  assert.ok(held.paused, "it says that it waits, and plays");
  assert.ok([1.77, 3.967, 5.121, 8.15].some((end) => Math.abs(held.t - end) < 0.12), `it waits at ${held.t}`);
  await step("Look at the total").click();
  await page.waitForFunction(() => document.querySelector("#how [aria-current=step]")?.textContent.includes("Look"));
  const [a, b] = [await state(before), await state(after)];
  assert.ok(a.t >= 5.1 && b.t >= 5.7, `the step starts at ${a.t} and ${b.t}`);
  assert.ok(!a.paused && !b.paused);
  await page.locator("#how [class*=done]").waitFor(); // "Fixed", while it rests
  await page.waitForFunction(() => document.querySelector('#how video').currentTime < 1);
  await until(after, "playing");
  await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
  await until(before, "paused");
  await until(after, "paused");
  // The three parts of recording follow their own video.
  const parts = page.locator("#features button");
  await parts.nth(2).click();
  await page.locator("#features [aria-current=step]", { hasText: "Name them" }).waitFor();
  assert.ok((await state(clip(page, "record", 1))).t >= 8);
  console.log("OK steps: one side waits, a step can be picked, it rests, starts again and stops out of sight");
  await close();
}

async function still() {
  const { page, close } = await home({ reducedMotion: "reduce" });
  await button(page, "Play").waitFor();
  await page.locator("#how button").first().scrollIntoViewIfNeeded();
  await sleep(800);
  await page.locator("#features button").first().scrollIntoViewIfNeeded();
  await sleep(800);
  for (const video of await page.locator("video").all()) {
    const { paused, t } = await state(video);
    assert.ok(paused && t < 0.1, "it plays with reduced motion");
  }
  assert.equal(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length), 0);
  await page.locator("#how button", { hasText: "Add a guest" }).click();
  await until(clip(page, "after"), "playing");
  console.log("OK reduced motion: nothing moves until a press");
  await close();
}

async function keyboard() {
  const { page, close } = await home();
  const seen = [];
  const total = await page.locator("a:visible, button:visible, summary:visible").count();
  for (let i = 0; i < total; i++) {
    await page.keyboard.press("Tab");
    seen.push(await page.evaluate(() => {
      const e = document.activeElement;
      const { outlineStyle, outlineWidth, outlineColor } = getComputedStyle(e);
      return { name: e.textContent || e.ariaLabel, ring: `${outlineStyle} ${outlineWidth} ${outlineColor}` };
    }));
  }
  // The thumbnails fade their ring in, so the color can be on its way.
  assert.deepEqual(seen.filter(({ ring }) => !ring.startsWith("solid 2px")), [], "no visible focus");
  assert.equal(new Set(seen.map(({ name }) => name)).size >= 20, true, "Tab does not reach everything");
  assert.equal(await page.evaluate(() => document.activeElement.closest("footer") !== null), true);
  const question = page.locator("summary", { hasText: "Who records the retake?" });
  const answer = page.getByText("Usually whoever reported the bug");
  assert.equal(await answer.isVisible(), false);
  await question.focus();
  await page.keyboard.press("Enter");
  await answer.waitFor();
  await page.keyboard.press("Enter");
  await answer.waitFor({ state: "hidden" });
  await button(page, "Story").focus();
  await page.keyboard.press("Space");
  await page.getByText("Every try, reply and result.").waitFor();
  console.log(`OK keyboard: ${total} things to press, all with a ring, and the questions open and close`);
  await close();
}

async function unfinished() {
  const { page, context, close } = await home({}, (_, context) => clockScreen(context));
  const strip = page.getByRole("region", { name: "Unfinished recordings" });
  assert.equal(await strip.count(), 0);
  await begin(page);
  await sleep(1200);
  await button(page, "Stop").click();
  await page.waitForURL("**/edit/**");
  await page.goto(BASE);
  await strip.waitFor();
  const [box, title] = [await strip.boundingBox(), await page.getByRole("heading", { level: 1 }).boundingBox()];
  assert.ok(box.y + box.height <= title.y, "it is not above the headline");
  await sleep(1200);
  await page.screenshot({ path: `${SHOTS}/home-unfinished.png` });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  await page.screenshot({ path: `${SHOTS}/home-unfinished-390.png` });
  await page.getByRole("link", { name: "Continue" }).click();
  await page.waitForURL("**/edit/**");
  await page.goto(BASE);
  await button(page, "Delete").click();
  await button(page, "Yes, delete").click();
  await strip.waitFor({ state: "detached" });
  assert.ok(context);
  console.log("OK an unfinished recording is above the headline, opens, and can be deleted");
  await close();
}

async function who() {
  const [guest, user] = [await makeAnonymous(), await makeUser()];
  await addReport(user, "The save button does nothing");
  const context = await open();
  const page = await context.newPage();
  await signIn(context, guest);
  await page.goto(BASE);
  await page.getByRole("heading", { name: "Prove it’s fixed." }).waitFor();
  await context.clearCookies();
  await signIn(context, user);
  await page.goto(BASE);
  await page.getByRole("heading", { name: "Nothing needs you." }).waitFor();
  await page.waitForFunction(() => document.title === "Retake");
  assert.equal(await page.locator("video").count(), 0);
  console.log("OK a guest without bugs sees the home page, someone with a bug the library");
  await context.close();
}

try {
  // Two at a time: more would slow the videos down.
  const checks = [steps, links, views, size([1440, 900]), size([800, 1000]), size([390, 844]), still, keyboard, unfinished, who];
  const problems = [];
  await Promise.all([1, 2].map(async () => {
    for (let run; (run = checks.shift()); ) await run().catch((error) => problems.push(error));
  }));
  if (problems.length) throw new AggregateError(problems, "home");
} finally {
  await browser.close();
  await cleanUp();
}
