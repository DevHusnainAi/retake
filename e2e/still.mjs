// A screen that stands still sends no frames. Sound, storage and steps must not care.
import assert from "node:assert/strict";
import { BASE, begin, button, clockScreen, dbAll, launch, readClock, sleep } from "./helpers.mjs";

const { browser, context, page } = await launch();
try {
  await context.addInitScript(() => (window.__still = true));
  await clockScreen(context);
  await begin(page); // nothing moves at first
  await sleep(3000);
  await page.evaluate(() => window.__screen.run());
  await sleep(1000);
  await button(page, "Mark step").click();
  await sleep(500);
  await page.evaluate(() => window.__screen.freeze());
  await sleep(4000); // and nothing moves at the end
  const [live] = await dbAll(page, "drafts");
  assert(live.duration > 7, `only ${live.duration} s stored while the screen stood still`);
  await button(page, "Stop").click();
  await page.waitForURL("**/edit/**");
  await page.locator("video").first().waitFor();
  const [draft] = await dbAll(page, "drafts");
  const src = await page.locator("video").first().getAttribute("src");
  const seen = await readClock(page, src, [draft.steps[0].t]);
  const [mark] = await page.evaluate(() => window.__marks);
  console.log("still screen: length", seen.duration.toFixed(2), "of", draft.duration.toFixed(2), "s, step error", (seen.clock[0] - mark).toFixed(3));
  assert(Math.abs(seen.duration - draft.duration) < 0.2);
  assert(Math.abs(seen.clock[0] - mark) < 0.1, "step is off");

  // Refresh when nothing has moved at all.
  await begin(page);
  await sleep(2500);
  page.once("dialog", (d) => d.accept());
  await page.reload();
  const last = (await dbAll(page, "drafts")).find((d) => d.id !== draft.id);
  await page.goto(`${BASE}/edit/${last.id}`);
  await page.locator("video").first().waitFor();
  const kept = await page.locator("video").first().evaluate((v) => v.duration);
  console.log("still screen, then refresh:", kept.toFixed(2), "s kept");
  assert(kept > 1.5);
  console.log("OK");
} finally {
  await browser.close();
}
