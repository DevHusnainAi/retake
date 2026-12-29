// The small window with the controls, where the browser has one.
import assert from "node:assert/strict";
import { BASE, button, dbAll, launch, SHOTS, sleep } from "./helpers.mjs";

const { browser, context, page } = await launch();
try {
  await page.goto(`${BASE}/record`);
  await sleep(1000);
  const opened = context.waitForEvent("page", { timeout: 8000 });
  await button(page, "Choose a screen and record").click();
  const small = await opened;
  await button(small, "Stop").waitFor({ timeout: 15000 });
  await sleep(1200);
  await button(small, "Mark step").click();
  await button(small, "Pause").click();
  await button(small, "Resume").waitFor();
  await small.setViewportSize({ width: 440, height: 300 });
  await small.screenshot({ path: `${SHOTS}/floating.png` });
  await button(small, "Resume").click();
  await sleep(600);
  const closed = small.waitForEvent("close");
  await button(small, "Stop").click();
  await page.waitForURL("**/edit/**");
  await closed;
  assert.equal((await dbAll(page, "drafts"))[0].steps.length, 1);
  console.log("OK");
} finally {
  await browser.close();
}
