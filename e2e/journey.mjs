// The whole product as it is now: record, name it, get the link, record a retake, say it is fixed, and
// someone with only the link sees both videos.
// Start the app first, then: node --env-file=.env.local e2e/journey.mjs
import assert from "node:assert/strict";
import { cleanUp, launch, SHOTS, userIn } from "./cloud.mjs";
import { BASE, begin, button, clockScreen, sleep, dbAll } from "./helpers.mjs";

const { browser, open } = await launch();
try {
  const context = await open({ viewport: { width: 1440, height: 900 } });
  await clockScreen(context);
  const page = await context.newPage();

  await begin(page);
  await sleep(2000);
  await button(page, "Pause").click();
  await sleep(300);
  const held = await page.getByRole("timer").innerText();
  await sleep(1200);
  assert.equal(await page.getByRole("timer").innerText(), held, "the clock runs on while paused");
  await button(page, "Resume").click();
  await sleep(1000);
  await button(page, "Stop recording").click();
  assert.match(await page.getByLabel("Title").getAttribute("placeholder"), /^Video from \d/);
  await page.getByLabel("Title").fill("The total is wrong");
  await page.getByLabel("From").fill("Ann");
  await button(page, "Get the link").click();
  await page.waitForURL("**/r/**", { timeout: 40_000 });
  await userIn(context);
  await page.getByRole("heading", { name: "The total is wrong" }).waitFor();
  const link = page.url().split("?")[0];
  await page.goto(link); // without the line about the copied link, which stands where the sender does
  await page.locator("main").getByText("Ann", { exact: true }).waitFor();
  console.log("OK recorded, named and shared");

  await page.goto(BASE);
  const report = await page.getByRole("link", { name: "The total is wrong" }).getAttribute("href");
  await begin(page, `${report}/retake`);
  const yours = page.getByRole("link", { name: "Your videos" });
  assert.equal(await yours.count(), 0, "a way out while it records");
  const noSteps = async () => assert.equal(await page.getByText(/\bsteps?\b|^Mark/i).count(), 0, "talks about steps that are not there");
  await noSteps();
  await sleep(2000);
  await button(page, "Stop recording").click();
  await page.getByRole("heading", { name: "Ready to share" }).waitFor();
  const editor = page.url();
  await yours.click(); // leaving loses nothing
  await page.waitForURL(`${BASE}/`);
  assert.equal((await dbAll(page, "drafts")).length, 1, "the recording is gone");
  await page.goto(editor);
  await page.getByText("“The total is wrong”, recorded again").waitFor();
  await button(page, "Play the first video").waitFor();
  await noSteps();
  const UPLOAD = "**/object/upload/sign/**";
  await page.route(UPLOAD, (route) => route.abort());
  await button(page, "Get the link").click();
  await page.getByRole("alert").filter({ hasText: "Your recording is safe in this browser" }).waitFor({ timeout: 40_000 });
  await page.unroute(UPLOAD);
  await page.reload(); // it is still there
  await button(page, "Get the link").click();
  await page.waitForURL("**/r/**", { timeout: 40_000 });
  // The page says it at once, and saves it behind that.
  const saved = page.waitForResponse((response) => response.request().method() === "POST" && "next-action" in response.request().headers());
  await page.getByRole("button", { name: "Yes, it’s done" }).click();
  await page.getByText("Done", { exact: true }).first().waitFor();
  await (await saved).finished();
  console.log("OK recorded again and done");

  const stranger = await (await open()).newPage();
  await stranger.goto(link);
  await stranger.getByRole("heading", { name: /^Done/ }).waitFor();
  await stranger.waitForFunction(() => {
    const videos = [...document.querySelectorAll("video")];
    return videos.length === 2 && videos.every((video) => video.readyState >= 2 && video.videoWidth > 0);
  });
  await stranger.screenshot({ path: `${SHOTS}/journey-stranger.png` });
  console.log("OK a stranger sees before and after on the same link");
} finally {
  await browser.close();
  await cleanUp();
}
