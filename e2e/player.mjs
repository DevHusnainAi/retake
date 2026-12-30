// The player with two videos: how large they are, and one of them large. Needs our example, see lib/example.ts.
// Start the app first, then: node --env-file=.env.local e2e/player.mjs
import assert from "node:assert/strict";
import { EXAMPLE } from "../lib/example.ts";
import { admin, BASE, button, check, launch, PHONE, SHOTS } from "./cloud.mjs";

const example = check(await admin.from("reports").select("recordings(steps)").eq("share_token", EXAMPLE)
  .order("created_at", { referencedTable: "recordings" }).single());
const marks = [example.recordings[0], example.recordings.at(-1)].map((r) => r.steps.map((s) => s.t));

const { browser, open } = await launch();
const videos = (page) => page.evaluate(() =>
  [...document.querySelectorAll("video")].map((v) => ({ t: v.currentTime, paused: v.paused })));
const past = (page, t) => page.waitForFunction((t) =>
  [...document.querySelectorAll("video")].every((v) => v.currentTime > t), t, { timeout: 20_000 });
/** Everything that matches is completely in the window. */
const fits = async (page, selector) => {
  const { height } = page.viewportSize();
  for (const item of await page.locator(selector).all()) {
    const box = await item.boundingBox();
    assert.ok(box.y >= 0 && box.y + box.height <= height, `${selector} is cut off: ${JSON.stringify(box)}`);
  }
};

try {
  for (const [width, height, least] of [[1440, 900, 660], [1920, 1080, 895], [390, 664, 350]]) {
    const phone = width < 500;
    const context = await open({ ...(phone && PHONE), viewport: { width, height } });
    const page = await context.newPage();
    await page.goto(`${BASE}/r/${EXAMPLE}`);
    await page.waitForFunction(() => [...document.querySelectorAll("video")].every((v) => v.readyState >= 2));
    const sizes = () => page.locator("video").evaluateAll((all) => all.map((v) => v.getBoundingClientRect().toJSON()));
    const small = await sizes();
    assert.equal(small[0].width, small[1].width);
    assert.ok(small[0].width >= least, `the videos are only ${small[0].width} px wide`);
    await fits(page, "video, .player button");
    const edge = async (selector) => (await page.locator(selector).first().boundingBox()).x;
    if (!phone) assert.equal(await edge("header svg"), await edge(".stage"));

    await page.evaluate(() => {
      window.__loads = 0;
      window.__same = [...document.querySelectorAll("video")];
      for (const v of window.__same) for (const e of ["loadstart", "seeking"]) v.addEventListener(e, () => window.__loads++);
    });
    await button(page, "Play").click();
    await past(page, 0.9);
    const together = async () => {
      const [a, b] = await videos(page);
      // The side that is through a step first waits there, so then they are apart as they should be.
      if (await page.locator("[data-waiting=true]").count()) return;
      // Before the first step they count from the start.
      const inStep = [a, b].map(({ t }, i) => t - (marks[i].findLast((mark) => mark <= t) ?? 0));
      assert.ok(Math.abs(inStep[0] - inStep[1]) < 0.15, `the sides are apart: ${inStep}`);
    };
    const large = button(page, "After large");
    const isLarge = (is) => page.locator(".player[data-large]").waitFor({ state: is ? "visible" : "detached" });
    const scroll = await page.evaluate(() => document.documentElement.scrollHeight);
    if (phone) await page.locator("video").last().tap();
    else await page.locator("video").last().click();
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
      same: [...document.querySelectorAll("video")].every((v, i) => v === window.__same[i]),
    }));
    assert.ok(same && loads === 0, `a video loaded or jumped: ${loads}`);
    console.log(`OK ${width}x${height} videos ${Math.round(small[0].width)} px, large ${Math.round(Math.max(after.width, after.height))} px, played on`);
    await context.close();
  }
} finally {
  await browser.close();
}
