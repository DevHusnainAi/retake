// What Retake is for, without an account: someone records and gets a link, a stranger on a phone watches it and
// comments, the answer comes back, and the next recording is on the same link, as before and after.
// Start the app first, then: node --env-file=.env.local e2e/core.mjs
import assert from "node:assert/strict";
import { cleanUp, launch, PHONE, SHOTS, userIn } from "./cloud.mjs";
import { begin, button, clockScreen } from "./helpers.mjs";

const TITLE = "New year check";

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
const record = async (page, path) => {
  await begin(page, path);
  await page.getByRole("timer").filter({ hasText: "0:05" }).waitFor();
  await button(page, "Stop recording").click();
};
const ready = (page, count) => page.waitForFunction((count) => {
  const videos = [...document.querySelectorAll("video")];
  return videos.length === count && videos.every((video) => video.readyState >= 2 && video.videoWidth > 0);
}, count);
/** Writes where the video is now, and says where that is. Without a name, when the page has it already. */
const say = async (page, text, name) => {
  const field = page.getByRole("textbox", { name: /^Comment at/ });
  await field.click(); // the video stops there
  await page.waitForFunction(() => document.querySelector("video").paused);
  await field.fill(text);
  if (name) await page.getByRole("textbox", { name: "Your name" }).fill(name);
  const at = await page.evaluate(() => document.querySelector("video").currentTime);
  await button(page, "Comment").and(page.locator("[type=submit]")).click();
  return at;
};
/** The comment is there, with who said it. Pressing its second goes there. */
const hears = async (page, text, name, at, timeout) => {
  const comment = page.getByRole("listitem").filter({ hasText: text });
  await comment.waitFor({ timeout });
  await comment.getByText(name, { exact: true }).waitFor();
  await comment.getByRole("button", { name: `Go to 0:${String(Math.floor(at)).padStart(2, "0")}` }).click();
  await page.waitForFunction((at) => Math.abs(document.querySelector("video").currentTime - at) < 0.5, at);
};
/** The line follows the mouse from the middle to a quarter. */
const drags = async (page) => {
  const line = page.getByRole("slider", { name: "Compare before and after" });
  const frame = await page.locator("video").first().boundingBox();
  const y = frame.y + frame.height / 4;
  await page.mouse.move(frame.x + frame.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(frame.x + frame.width / 4, y, { steps: 5 });
  await page.mouse.up();
  const now = Number(await line.inputValue());
  assert.ok(Math.abs(now - 25) < 4, `the line is at ${now}`);
};
/** Only the browser that made the video gets these. */
const ownersOnly = (page) => [
  page.getByRole("link", { name: "Record again" }), page.getByRole("button", { name: "More", exact: true }), page.getByRole("link", { name: "Your videos" }),
  page.getByText(/^(Delete video|Turn link off|Not yet|Yes, it’s done)$/), button(page, /^Delete the comment/),
];
const strangerHasNoneOfIt = async (page) => {
  for (const thing of ownersOnly(page)) assert.equal(await thing.count(), 0, `the stranger has ${thing}`);
};

try {
  const maker = await person("maker", { viewport: { width: 1440, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] });
  await clockScreen(maker);
  const own = await maker.newPage();
  await record(own);
  await own.getByLabel("Title").fill(TITLE);
  await own.getByLabel("From").fill("Ann");
  await button(own, "Get the link").click();
  await own.waitForURL("**/r/**", { timeout: 40_000 });
  assert.ok(!(await userIn(maker)).email, "the maker has an account");
  await own.getByText("Link copied. Paste it anywhere.").waitFor();
  const link = await own.evaluate(() => navigator.clipboard.readText());
  await own.waitForURL(link); // the address is the link itself
  for (const thing of ownersOnly(own).slice(0, 3)) await thing.waitFor();
  await own.getByRole("link", { name: "Record again" }).and(own.locator(":visible")).waitFor();
  const again = await own.getByRole("link", { name: "Record again" }).boundingBox();
  assert.ok(again.y + again.height <= 900, "Record again is below the fold");
  console.log("OK a guest recorded, and the link is copied and is the address of the page");

  const phone = await person("stranger", PHONE);
  const stranger = await phone.newPage();
  await stranger.goto(link);
  await stranger.getByRole("heading", { name: TITLE }).waitFor();
  await stranger.getByText("Ann", { exact: true }).first().waitFor();
  await ready(stranger, 1);
  await strangerHasNoneOfIt(stranger);
  await button(stranger, /^Play/).first().click();
  await stranger.waitForFunction(() => {
    const video = document.querySelector("video");
    return !video.paused && video.currentTime > 1.5 && video.getVideoPlaybackQuality().totalVideoFrames > 10;
  });
  const asked = await say(stranger, "The button is too small", "Ben");
  await hears(stranger, "The button is too small", "Ben", asked);
  console.log("OK a stranger on a phone watches and comments, and has no buttons of the maker");

  // Both pages ask for what is new every ten seconds.
  await hears(own, "The button is too small", "Ben", asked, 25_000);
  const answered = await say(own, "I make it bigger"); // she gave her name with the video
  await hears(own, "I make it bigger", "Ann", answered);
  await hears(stranger, "I make it bigger", "Ann", answered, 25_000);
  console.log("OK the comment comes to the maker by itself, and the answer to the stranger");

  await own.getByRole("link", { name: "Record again" }).click();
  await own.waitForURL("**/retake");
  await record(own, new URL(own.url()).pathname);
  await button(own, "Get the link").click();
  await own.waitForURL("**/r/**", { timeout: 40_000 });
  await own.getByText("Link copied. Paste it anywhere.").waitFor();
  assert.equal(await own.evaluate(() => navigator.clipboard.readText()), link);
  await own.getByText("Is this one better?").waitFor();
  await ready(own, 2);
  await drags(own);

  await button(stranger, "Show it").click({ timeout: 25_000 });
  await ready(stranger, 2);
  await strangerHasNoneOfIt(stranger);
  await drags(stranger);
  await Promise.all(Object.entries({ own, stranger }).map(([name, page]) => page.screenshot({ path: `${SHOTS}/core-${name}.png` })));
  console.log("OK recorded again on the same link, and both drag the line between before and after");

  await button(own, "Yes, it’s done").click();
  await stranger.getByText("Done", { exact: true }).first().waitFor({ timeout: 25_000 });
  await stranger.reload();
  await hears(stranger, "The button is too small", "Ben", asked);
  console.log("OK the stranger sees that it is done, and everything is there after a reload");

  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  await cleanUp();
}
