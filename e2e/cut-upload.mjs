// A recording is never lost: the tab closed in the middle of the upload, a connection that dies without a
// word, and a server that never answers. And signing out without a connection.
// Start the app first, then: node --env-file=.env.local e2e/cut-upload.mjs
import assert from "node:assert/strict";
import { addReport, BASE, button, cleanUp, filesOf, launch, makeAnonymous, makeUser, savedBy, SHOTS, signIn, userIn } from "./cloud.mjs";
import { begin, clockScreen, dbAll, pictures, sleep } from "./helpers.mjs";

const { browser, open } = await launch();
const UPLOAD = "**/object/upload/sign/**";
const never = () => new Promise(() => {});

/** Someone with a recording that is ready to be saved. */
async function ready(name, user, path = "/record") {
  const context = await open();
  await signIn(context, user ?? (await makeUser()));
  await clockScreen(context);
  const page = await context.newPage();
  await begin(page, path);
  await sleep(2400);
  await button(page, "Stop recording").click();
  await page.waitForURL("**/edit/**");
  if (path === "/record") {
    await page.getByLabel("Title").fill(name);
    await page.getByLabel("From").fill("Ann");
  }
  return { context, page, path };
}
const safe = (page) => page.getByRole("alert").filter({ hasText: "Your recording is safe in this browser" });
const saves = async (context, page, press) => {
  await button(page, press).click();
  await page.waitForURL("**/r/**", { timeout: 40_000 });
  assert.equal((await dbAll(page, "drafts")).length, 0);
  assert.equal((await savedBy(context)).length, 1);
};

async function closed({ context, page }) {
  let started;
  const uploading = new Promise((done) => (started = done));
  await context.route(UPLOAD, () => (started(), never()));
  await button(page, "Get the link").click();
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
  assert.equal(await later.getByLabel("Title").inputValue(), "Closed in the middle");
  await saves(context, later, "Get the link");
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
  await quiet("Get the link", UPLOAD, (request) => request.method() === "PUT");
  await page.screenshot({ path: `${SHOTS}/cut-upload.png` });
  console.log("OK a dead connection says so, and the recording is safe");
  await page.clock.resume();
  await saves(context, page, "Get the link");
  console.log("OK the next try saves it, once");
}

async function noAnswer({ page }) {
  await page.clock.install();
  let started;
  const waiting = new Promise((done) => (started = done));
  await page.route("**/edit/**", (route) => (route.request().method() === "POST" ? (started(), never()) : route.fallback()));
  await button(page, "Get the link").click();
  await waiting;
  await page.clock.runFor(121_000);
  await safe(page).waitFor();
  assert.equal((await dbAll(page, "drafts")).length, 1);
  console.log("OK a server that does not answer says so too");
}

/** A server error, an address that is too old, no connection, and a reload halfway. Then it works, and there is one copy. */
async function fails({ context, page, path }) {
  const user = await userIn(context);
  const before = (await filesOf(user.id)).filter((file) => !file.endsWith(".jpg")).length;
  const share = () => button(page, "Get the link").click();
  const says = (text) => page.getByRole("alert").filter({ hasText: text }).waitFor({ timeout: 40_000 });
  const name = path === "/record" ? "first" : "again";

  await page.route(UPLOAD, (route) => route.fulfill({ status: 500, body: "{}" }));
  await share();
  await says("The upload did not work. Your recording is safe in this browser.");
  await pictures(page, `${name}-upload-failed`);
  await page.unroute(UPLOAD);

  // An old address gets this answer. The next press asks for a new one.
  const old = [];
  await page.route(UPLOAD, (route) => (old.push(route.request().url()), route.fulfill({ status: 400, body: '{"error":"InvalidJWT"}' })));
  await share();
  await says("The upload did not work again.");
  await pictures(page, `${name}-upload-failed-again`);
  await page.unroute(UPLOAD);

  await context.setOffline(true);
  await share();
  await says("You are offline. Your recording is safe in this browser.");
  await pictures(page, `${name}-upload-offline`);
  await context.setOffline(false);

  let started;
  const uploading = new Promise((done) => (started = done));
  await page.route(UPLOAD, () => (started(), never()));
  await share();
  await uploading;
  let warned = false;
  page.once("dialog", (dialog) => ((warned = true), dialog.accept()));
  await page.reload();
  assert.ok(warned, "no warning before leaving an upload");
  await page.unroute(UPLOAD);

  const addresses = [];
  page.on("request", (request) => request.method() === "PUT" && request.url().includes("/upload/sign/") && addresses.push(request.url()));
  await share();
  await page.waitForURL(path === "/record" ? "**/r/**" : /\/(r|report)\/[^/]+$/, { timeout: 40_000 });
  assert.ok(addresses.length && !addresses.includes(old[0]), "the old address is used again");
  assert.equal((await dbAll(page, "drafts")).length, 0);
  assert.equal((await filesOf(user.id)).filter((file) => !file.endsWith(".jpg")).length, before + 1, "a second copy of the video");
  assert.equal((await savedBy(context)).length, before + 1);
  console.log(`OK an upload that fails in every way is saved once at ${name}`);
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
  const guest = await makeAnonymous();
  const first = await addReport(guest, "Which poster for spring?", 2, []);
  recorded.push(await ready("Fails", guest), await ready("", guest, `/report/${first.id}/retake`));
  const results = await Promise.allSettled([closed(recorded[0]), silent(recorded[1]), noAnswer(recorded[2]), signOut()]);
  for (const { reason } of results) if (reason) console.error(reason);
  assert.ok(results.every((result) => result.status === "fulfilled"));
  // These two are of one guest, so not at the same time.
  await fails(recorded[3]);
  await fails(recorded[4]);
} finally {
  await browser.close();
  await cleanUp();
}
