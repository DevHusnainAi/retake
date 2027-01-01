// What Retake is for: someone records and sends a link, a stranger on a phone watches it and comments without an
// account, and the comment comes to the two open tabs of the sender by itself: the link's page and their own page.
// Start the app first, then: node --env-file=.env.local e2e/core.mjs
import assert from "node:assert/strict";
import { cleanUp, launch, PHONE, SHOTS, userIn } from "./cloud.mjs";
import { BASE, begin, button, clockScreen } from "./helpers.mjs";

const TITLE = "New year check";
const TEXT = "Looks good to me";

const { browser, open } = await launch();
const errors = [];
/** Someone with a browser of their own. Whatever goes wrong on their pages is kept. */
const person = async (who, options) => {
  const context = await open(options);
  context.on("weberror", (event) => errors.push(`${who}: ${event.error().message}`));
  context.on("console", (message) => {
    const where = message.location().url.split("?")[0]; // without the part that signs it
    // The browser looks for that one by itself. Retake's icon has another name.
    if (message.type() === "error" && !where.endsWith("/favicon.ico")) errors.push(`${who}: ${message.text()} at ${where}`);
  });
  return context;
};
const heading = (page) => page.getByRole("heading", { name: TITLE }).first();
const comment = (page) => page.getByRole("listitem").filter({ hasText: TEXT });
/** The comment is there, with who said it and the second that it is about. Going there goes to that second. */
const hasComment = async (page, second, timeout) => {
  await comment(page).waitFor({ timeout });
  await comment(page).getByText("Ben", { exact: true }).waitFor();
  await comment(page).getByRole("button", { name: `Go to ${second.clock}` }).click();
  await page.waitForFunction((at) => Math.abs(document.querySelector("video").currentTime - at) < 0.5, second.at);
};

try {
  const sender = await person("sender", { viewport: { width: 1440, height: 790 } });
  await clockScreen(sender);
  const linkTab = await sender.newPage();
  await begin(linkTab);
  await linkTab.getByRole("timer").filter({ hasText: "0:05" }).waitFor();
  await button(linkTab, "Stop recording").click();
  await linkTab.getByLabel("Title").fill(TITLE);
  await linkTab.getByLabel("From").fill("Ann");
  await button(linkTab, "Get the link").click();
  await linkTab.waitForURL("**/r/**", { timeout: 40_000 });
  await userIn(sender);
  await heading(linkTab).waitFor();
  const link = linkTab.url().split("?")[0];

  const ownTab = await sender.newPage();
  await ownTab.goto(BASE);
  await ownTab.getByRole("link", { name: TITLE }).first().click();
  await ownTab.waitForURL("**/report/**");
  await heading(ownTab).waitFor();
  for (const tab of [linkTab, ownTab]) {
    assert.equal(await comment(tab).count(), 0);
    await tab.evaluate(() => (window.__sameLoad = true));
  }
  console.log("OK recorded and shared, and open in two tabs");

  const stranger = await (await person("stranger", PHONE)).newPage();
  await stranger.goto(link);
  await heading(stranger).waitFor();
  await stranger.getByText("Ann", { exact: true }).first().waitFor();
  await button(stranger, /^Play/).first().click();
  await stranger.waitForFunction(() => {
    const video = document.querySelector("video");
    return !video.paused && video.videoWidth > 0 && video.currentTime > 1.5 && video.getVideoPlaybackQuality().totalVideoFrames > 10;
  });
  console.log("OK a stranger on a phone sees who sent it, and it plays");

  const field = stranger.getByRole("textbox", { name: /^Comment at/ });
  await field.click(); // the video stops there
  await stranger.waitForFunction(() => document.querySelector("video").paused);
  await field.fill(TEXT);
  await stranger.getByRole("textbox", { name: /name/i }).fill("Ben");
  const at = await stranger.evaluate(() => document.querySelector("video").currentTime);
  const second = { at, clock: `0:${String(Math.floor(at)).padStart(2, "0")}` };
  await button(stranger, "Comment").and(stranger.locator("[type=submit]")).click();
  // The sender does nothing. Each tab asks every ten seconds.
  await Promise.all([hasComment(stranger, second), hasComment(linkTab, second, 25_000), hasComment(ownTab, second, 25_000)]);
  for (const tab of [linkTab, ownTab]) assert.ok(await tab.evaluate(() => window.__sameLoad), "a tab of the sender was loaded again");
  await Promise.all(Object.entries({ linkTab, ownTab, stranger }).map(([name, page]) => page.screenshot({ path: `${SHOTS}/core-${name}.png` })));
  console.log("OK the comment is at its second, and came to both tabs of the sender by itself");

  await stranger.reload();
  await hasComment(stranger, second);
  console.log("OK the stranger still sees it after a reload");

  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await cleanUp();
}
