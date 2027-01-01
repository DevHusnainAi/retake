// A forgotten password: asking for the link, and choosing a new password with it. No email is ever sent:
// links come from the admin API, and this file answers the requests that would send one.
// Needs an app of its own that talks to Supabase through this file:
//   export NEXT_PUBLIC_SUPABASE_URL=http://localhost:3199 BASE_URL=http://localhost:3130
//   npx next dev -p 3130, and: SUPABASE=<the real address> node --env-file=.env.local e2e/forgot-password.mjs
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { addReport, admin, BASE, button, check, cleanUp, launch, makeAnonymous, makeUser, PHONE, SHOTS, signIn, stranger, userIn } from "./cloud.mjs";

/** What asking for an email gets as an answer, and after how long. */
let recover = [200, {}];
let slow = 0;
/** Whether saving a new password fails. */
let broken = false;
const asked = [];
/** Every address the app asked for through this file. */
const passed = [];
const proxy = createServer(async (request, response) => {
  passed.push(request.url);
  const body = Buffer.concat(await Array.fromAsync(request));
  const say = (status, answer) => response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(answer));
  if (request.url.startsWith("/auth/v1/recover")) {
    asked.push(JSON.parse(body).email);
    await new Promise((done) => setTimeout(done, slow));
    return recover === null ? request.socket.destroy() : say(...recover);
  }
  if (broken && request.method === "PUT" && request.url.startsWith("/auth/v1/user")) return say(500, {});
  const headers = { ...request.headers };
  for (const name of ["host", "connection", "content-length", "transfer-encoding", "expect"]) delete headers[name];
  const answer = await fetch(process.env.SUPABASE + request.url, { method: request.method, headers, body: body.length ? body : undefined });
  const back = Object.fromEntries(answer.headers);
  for (const name of ["content-encoding", "content-length", "transfer-encoding", "connection"]) delete back[name];
  response.writeHead(answer.status, back).end(Buffer.from(await answer.arrayBuffer()));
}).listen(3199);

// Before anything can send an email: the app has to look for an unknown link through this file.
const unknown = randomBytes(24).toString("base64url");
await fetch(`${BASE}/r/${unknown}`);
if (!passed.some((url) => url.includes(unknown))) {
  console.error("STOPPED: this app talks to the real Supabase and would send real emails. See the top of this file.");
  process.exit(1);
}

const { browser, open } = await launch();
try {
  const ann = await makeUser();
  await addReport(ann, "Ann's bug");
  const link = async () =>
    `${BASE}/new-password#${check(await admin.auth.admin.generateLink({ type: "recovery", email: ann.email })).properties.hashed_token}`;
  const works = async (password) => !(await stranger().auth.signInWithPassword({ email: ann.email, password })).error;

  // Asking for the link.
  const context = await open({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const shot = (name, of = page) => of.screenshot({ path: `${SHOTS}/forgot-${name}.png` });
  /** React has taken over the page. */
  const ready = (of) => of.waitForFunction(() => Object.keys(document.forms[0] ?? {}).some((key) => key.startsWith("__react")));
  await page.goto(`${BASE}/sign-in`);
  await ready(page);
  await shot("sign-in");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await page.waitForURL(`${BASE}/forgot-password`);
  const same = `If ${ann.email} has an account, a link is on its way.`;
  const times = [];
  const error = (error_code) => ({ error_code, msg: error_code });
  for (const [answer, says, takes = 0] of [
    [[200, {}], same], // not timed: a dev server builds the page's code for the first one
    [[200, {}], same],
    [[200, {}], same, 3000], // an email that is really sent takes longer
    // These two only happen to an email with an account.
    [[500, error("unexpected_failure")], same],
    [[429, error("over_email_send_rate_limit")], same],
    [[429, error("over_request_rate_limit")], "Too many tries."],
    [null, "Check your connection and try again."],
  ]) {
    [recover, slow] = [answer, takes];
    await page.getByLabel("Email").fill(ann.email);
    const start = Date.now();
    await button(page, "Send the link").click();
    await page.getByText(says).waitFor();
    if (says !== same) continue;
    times.push(Date.now() - start);
    await shot("sent");
    assert.ok(await button(page, /^Send again in \d+ s$/).isDisabled(), "it can be sent again at once");
    await button(page, "Use another email").click();
  }
  times.shift();
  assert.ok(Math.max(...times) - Math.min(...times) < 700, `the time tells who has an account: ${times}`);
  assert.ok(asked.length >= 6 && asked.every((email) => email === ann.email));
  console.log("OK the same words after the same time with and without an account, and when sending fails");

  // Again after a minute, by the clock of the page.
  [recover, slow] = [[200, {}], 0];
  await page.clock.install();
  await page.goto(`${BASE}/forgot-password`);
  await ready(page);
  await page.getByLabel("Email").fill(ann.email);
  await button(page, "Send the link").click();
  await page.getByRole("heading", { name: "Check your email." }).and(page.locator(":focus")).waitFor();
  await page.clock.runFor(30_000);
  const left = Number((await button(page, /^Send again in/).innerText()).match(/\d+/)[0]);
  assert.ok(left > 20 && left <= 30, `${left} seconds left after 30`);
  await page.clock.runFor(31_000);
  const count = asked.length;
  await button(page, "Send again").click();
  await button(page, /^Send again in/).waitFor();
  assert.equal(asked.length, count + 1);
  await page.clock.resume();
  console.log("OK it can be sent again after a minute, and to another email");

  // In a browser that never asked for it.
  const other = await open({ ...PHONE, viewport: { width: 390, height: 664 } });
  const phone = await other.newPage();
  const seen = [];
  phone.on("request", (request) => seen.push(request.url()));
  const save = async (of, password) => {
    await of.getByRole("textbox", { name: "New password" }).fill(password);
    await button(of, "Save and sign in").click();
  };
  const [first, password] = [await link(), randomUUID()];
  await phone.goto(first);
  await phone.getByRole("heading", { name: "A new password." }).waitFor();
  await phone.reload(); // looking at the page does not use up the link
  await ready(phone);
  await phone.evaluate(() => (document.forms[0].noValidate = true));
  await save(phone, "short");
  await phone.getByText("at least 8 characters.").waitFor();
  assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "the page is too wide");
  await shot("new-phone", phone);
  await save(phone, password);
  await phone.getByRole("heading", { name: "Good morning." }).waitFor();
  await shot("saved", phone);
  await phone.waitForURL(`${BASE}/`);
  await phone.getByText("Ann's bug").first().waitFor();
  assert.equal((await userIn(other)).id, ann.id);
  assert.ok(await works(password));
  assert.ok(!(await works(ann.password)));
  assert.ok((await ann.client.auth.refreshSession()).error, "the old session goes on");
  const secret = first.split("#")[1];
  assert.ok(seen.every((url) => !url.includes(secret)), "the code is in an address that was sent");
  console.log("OK a new password in another browser, signed in, and the other sessions ended");

  // Links that do not work, in the same tab one after another.
  const old = "It may be too old, already used or cut short.";
  await page.goto(first);
  await save(page, randomUUID());
  await page.getByText(old).waitFor();
  await page.getByRole("heading", { name: "This link no longer works." }).waitFor();
  assert.equal(await page.getByText(/expired/i).count(), 0, "nobody knows that it expired");
  await shot("used");
  const replaced = await link();
  const newest = await link();
  /** Only the part after the # changes, and the page starts again for that. */
  const openInSameTab = (url) => Promise.all([page.waitForEvent("load"), page.goto(url)]);
  await openInSameTab(replaced);
  assert.equal(await page.getByText(old).count(), 0, "still talks about the last link");
  await save(page, randomUUID());
  await page.getByText(old).waitFor();
  await page.goto(`${BASE}/new-password`);
  await page.getByRole("heading", { name: "This link is incomplete." }).waitFor();
  await page.getByLabel("Email").fill(ann.email);
  await button(page, "Send a new link").click();
  await page.getByText(same).waitFor();
  assert.ok(await works(password));
  console.log("OK used, replaced and cut links say so, and lead to a new one");

  await page.goto(newest);
  await page.route("**/new-password", (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));
  await save(page, randomUUID());
  await page.getByText("Check your connection and try again.").waitFor();
  await page.unroute("**/new-password");
  broken = true;
  await save(page, randomUUID());
  await page.getByText("this link is now used up").waitFor();
  broken = false;
  assert.equal(await userIn(context), null, "signed in without a new password");
  assert.ok(await works(password));
  await openInSameTab(await link());
  await save(page, password); // the one they had
  await page.waitForURL(`${BASE}/`);
  console.log("OK no connection keeps the link, and a failed save signs nobody in");

  const guest = await makeAnonymous();
  await addReport(guest, "A guest's bug");
  const third = await open();
  await signIn(third, guest);
  const guestPage = await third.newPage();
  await guestPage.goto(await link());
  await guestPage.getByText("not kept under an email").waitFor();
  console.log("OK a guest hears that they would lose their bugs");
} finally {
  await browser.close();
  await cleanUp();
  proxy.close();
  proxy.closeAllConnections();
}
