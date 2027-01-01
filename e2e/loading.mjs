// What shows while the library or a report is on its way, and that nothing jumps when it comes.
// Start the app first (npm run build, npx next start -p 3101), then: node --env-file=.env.local e2e/loading.mjs
import assert from "node:assert/strict";
import { addRecording, addReport, BASE, cleanUp, launch, makeUser, PHONE, SHOTS, signIn } from "./cloud.mjs";

const SIZES = [[1440, 900], [1024, 768], [390, 664], [320, 568]];
const { browser, open } = await launch();
const box = async (page, selector) => {
  const { x, y, width, height } = await page.locator(selector).first().boundingBox();
  return [x, y, width, height].map(Math.round);
};
const near = (a, b, what) => assert.ok(a.every((v, i) => Math.abs(v - b[i]) <= 1), `${what} jumps from ${a} to ${b}`);
/** Holds back what the server says about this page until release() is called. The loading page is not held. */
async function hold(page, path) {
  let release;
  const gate = new Promise((ok) => (release = ok));
  await page.route(`**${path}?_rsc=*`, async (route) => {
    if (!route.request().headers()["next-router-prefetch"]) await gate;
    return route.continue();
  });
  return release;
}

async function check([width, height]) {
  const name = `${width}x${height}`;
  const context = await open({ ...(width < 500 && PHONE), viewport: { width, height } });
  await signIn(context, ann);
  const page = await context.newPage();
  const shot = (what) => page.screenshot({ path: `${SHOTS}/loading-${what}-${name}.png` });
  await page.goto(BASE);
  await page.waitForLoadState("networkidle");

  for (const [id, title, video] of [[one.id, "One video", "section[aria-label=Video] [class*=frame]"], [two.id, "Two videos", "section[aria-label='Before and after'] [class*=frame]"]]) {
    let release = await hold(page, `/report/${id}`);
    // Each title that is on the screen from the press on. The address changes on the way, and nobody may see that.
    await page.evaluate(() => {
      window.__titles = [];
      requestAnimationFrame(function look() {
        const title = document.querySelector("h1")?.textContent ?? "nothing";
        if (window.__titles.at(-1) !== title) window.__titles.push(title);
        requestAnimationFrame(look);
      });
    });
    await page.getByRole("link", { name: title }).first().click();
    await page.locator("[aria-busy]").waitFor({ timeout: 1000 });
    await page.getByRole("heading", { name: title }).waitFor();
    const before = await box(page, "[aria-busy] [class*=frame]");
    const below = await Promise.all(["ask", "panel"].map((part) => box(page, `[aria-busy] [class*=${part}]`)));
    await shot(title.replace(" ", "-"));
    release();
    await page.locator("[aria-busy]").waitFor({ state: "detached" });
    near(before, await box(page, video), title);
    // At 320 the words of the row may need one more line, which nobody knows before. There only its place counts.
    const [row, comments] = [await box(page, "[aria-label='Next step']"), await box(page, "[aria-label=Comments]")];
    near(below[0].slice(0, width < 390 ? 3 : 4), row, `${title} ${name}: the row below it`);
    if (width >= 390) near(below[1].slice(0, 3), comments, `${title} ${name}: the comments`);
    await page.waitForURL("**/r/**");
    await page.waitForLoadState("networkidle");
    const titles = await page.evaluate(() => window.__titles);
    assert.deepEqual(titles.slice(1), [title], "something else shows on the way");

    // Back over the logo, so the library is asked for again.
    release = await hold(page, "/");
    await page.getByRole("link", { name: "Retake", exact: true }).click();
    await page.locator("[inert] main").first().waitFor({ timeout: 1000 });
    const record = await box(page, "header a[href='/record']");
    const card = await box(page, "main [class*=take]");
    await shot("library");
    release();
    await page.locator("[inert] main").first().waitFor({ state: "detached" });
    await page.evaluate(() => Promise.all(document.getAnimations()
      .filter((animation) => animation.timeline === document.timeline) // not the one that follows the scrolling
      .map((animation) => animation.finished))); // the cards come in
    near(record, await box(page, "header a[href='/record']"), "the button");
    near(card, await box(page, "main [class*=take]"), "the first picture");
    await page.waitForLoadState("networkidle");
  }
  console.log(`OK ${name} nothing jumps`);
  await context.close();
}

/** Someone new never sees a library, also not for a moment. */
async function stranger() {
  const context = await open();
  const page = await context.newPage();
  await page.addInitScript(() => {
    new MutationObserver(() => {
      if (document.querySelector("[data-shell]")) window.__library = true;
    }).observe(document, { subtree: true, childList: true });
  });
  await page.goto(BASE);
  await page.getByRole("link", { name: "Record a video" }).first().click();
  await page.waitForURL("**/record");
  await page.waitForLoadState("networkidle");
  const release = await hold(page, "/");
  await page.getByRole("link", { name: "Retake", exact: true }).click();
  // Only the sky is there at once.
  await page.locator("[class*=waiting]").first().waitFor({ timeout: 1000 });
  await page.screenshot({ path: `${SHOTS}/loading-home.png` });
  release();
  await page.getByRole("heading", { name: "Say it once." }).waitFor();
  assert.equal(await page.evaluate(() => window.__library), undefined, "a stranger saw a library");
  console.log("OK a stranger only sees the home page");
}

let ann, one, two;
try {
  ann = await makeUser();
  [one, two] = [await addReport(ann, "One video", 2, [0.2, 0.8]), await addReport(ann, "Two videos", 2, [0.2, 0.8])];
  await addRecording(ann, two.id, "retake", 2, [0.2, 0.8], "fixed");
  const results = await Promise.allSettled([stranger(), ...SIZES.map(check)]);
  const problems = results.filter((r) => r.status === "rejected").map((r) => r.reason);
  if (problems.length > 0) throw new AggregateError(problems, "loading");
} finally {
  await browser.close();
  await cleanUp();
}
