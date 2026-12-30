// A recording is never lost: the tab closed in the middle of the upload, a connection that dies without a
// word, and a server that never answers. And signing out without a connection.
// Start the app first, then: node --env-file=.env.local e2e/cut-upload.mjs
import assert from "node:assert/strict";
import { BASE, button, cleanUp, launch, makeUser, savedBy, SHOTS, signIn } from "./cloud.mjs";
import { begin, clockScreen, dbAll, sleep } from "./helpers.mjs";

const { browser, open } = await launch();
const UPLOAD = "**/object/upload/sign/**";
const never = () => new Promise(() => {});

/** Someone with a recording that is ready to be saved. */
async function ready(name) {
  const context = await open();
  await signIn(context, await makeUser());
  await clockScreen(context);
  const page = await context.newPage();
  await begin(page);
  await sleep(1200);
  await button(page, "Mark step").click();
  await sleep(1200);
  await button(page, "Stop").click();
  await page.waitForURL("**/edit/**");
  await page.getByLabel("Name of the bug").fill(name);
  await page.getByLabel("Name of step 1").fill("Press Save");
  return { context, page };
}
const safe = (page) => page.getByRole("alert").filter({ hasText: "Your recording is safe in this browser" });
const saves = async (context, page, press) => {
  await button(page, press).click();
  await page.waitForURL("**/report/**", { timeout: 40_000 });
  assert.equal((await dbAll(page, "drafts")).length, 0);
  assert.equal((await savedBy(context)).length, 1);
};

async function closed({ context, page }) {
  let started;
  const uploading = new Promise((done) => (started = done));
  await context.route(UPLOAD, () => (started(), never()));
  await button(page, "Save bug").click();
  await uploading;
  await page.close();
  await context.unroute(UPLOAD);
  assert.equal((await savedBy(context)).length, 0);

  const later = await context.newPage();
  await later.goto(BASE);
  await later.getByRole("link", { name: "Drafts" }).click();
  await later.getByText("Closed in the middle").waitFor();
  await later.getByRole("link", { name: "Continue" }).click();
  await later.waitForURL("**/edit/**");
  assert.equal(await later.getByLabel("Name of step 1").inputValue(), "Press Save");
  await saves(context, later, "Save bug");
  console.log("OK the tab was closed in the middle, and the recording is saved later, once");
}

async function silent({ context, page }) {
  await page.clock.install();
  const quiet = async (press, pattern, matches) => {
    let started;
    const waiting = new Promise((done) => (started = done));
    await page.route(pattern, (route) => (matches(route.request()) ? (started(), never()) : route.fallback()));
    await button(page, press).click();
    // Making the video needs the clock too.
    await Promise.race([waiting, (async () => { for (;;) { await sleep(100); await page.clock.runFor(100); } })()]);
    await page.clock.runFor(60_000);
    assert.equal(await safe(page).count(), 0, "gives up too early");
    await page.clock.runFor(61_000);
    await safe(page).waitFor();
    assert.equal((await dbAll(page, "drafts")).length, 1);
    await page.unroute(pattern);
  };
  await quiet("Save bug", UPLOAD, (request) => request.method() === "PUT");
  await page.screenshot({ path: `${SHOTS}/cut-upload.png` });
  console.log("OK a dead connection says so, and the recording is safe");
  await page.clock.resume();
  await saves(context, page, "Try again");
  console.log("OK the next try saves it, once");
}

async function noAnswer({ page }) {
  await page.clock.install();
  let started;
  const waiting = new Promise((done) => (started = done));
  await page.route("**/edit/**", (route) => (route.request().method() === "POST" ? (started(), never()) : route.fallback()));
  await button(page, "Save bug").click();
  await waiting;
  await page.clock.runFor(121_000);
  await safe(page).waitFor();
  assert.equal((await dbAll(page, "drafts")).length, 1);
  console.log("OK a server that does not answer says so too");
}

async function signOut() {
  const context = await open();
  await signIn(context, await makeUser());
  const page = await context.newPage();
  await page.goto(`${BASE}/settings`);
  await page.waitForFunction(() => Object.keys(document.forms[0] ?? {}).some((key) => key.startsWith("__react")));
  await context.setOffline(true);
  await button(page, "Sign out").click();
  await page.getByRole("alert").filter({ hasText: "Check your connection" }).waitFor();
  assert.ok(await button(page, "Sign out").isEnabled());
  await page.screenshot({ path: `${SHOTS}/sign-out-offline.png` });
  await context.setOffline(false);
  await button(page, "Sign out").click();
  await page.waitForURL(`${BASE}/`);
  console.log("OK signing out without a connection says so, and works after that");
}

try {
  // One after the other: a browser has only one floating window for the recorder.
  const recorded = [];
  for (const name of ["Closed in the middle", "A dead connection", "No answer"]) recorded.push(await ready(name));
  const results = await Promise.allSettled([closed(recorded[0]), silent(recorded[1]), noAnswer(recorded[2]), signOut()]);
  for (const { reason } of results) if (reason) console.error(reason);
  assert.ok(results.every((result) => result.status === "fulfilled"));
} finally {
  await browser.close();
  await cleanUp();
}
