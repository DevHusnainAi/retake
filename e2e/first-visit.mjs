// "/" for someone without a session is a page that is ready since the build. Everyone else gets their own, and
// nobody keeps the wrong one after signing in or out. Needs a build: npm run build, npx next start -p 3101,
// then: node --env-file=.env.local e2e/first-visit.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { addReport, admin, BASE, button, check, cleanUp, launch, makeAnonymous, makeUser, signIn } from "./cloud.mjs";

const { browser, open } = await launch();
const html = { accept: "text/html" };
const get = async (path, init = {}) => {
  const response = await fetch(BASE + path, { redirect: "manual", ...init, headers: { ...html, ...init.headers } });
  return { response, text: await response.text() };
};
const isReady = ({ response }) => response.headers.get("x-nextjs-cache") === "HIT";
const words = (page) => page.getByRole("heading", { name: "Say it once." });
const video = (page, title) => page.getByRole("link", { name: title }).first();
/** The library is there, and no home page. */
const library = async (page, title) => {
  await video(page, title).waitFor();
  assert.equal(await words(page).count(), 0, "the home page is still there");
};
const home = async (page, title) => {
  await words(page).waitFor();
  assert.equal(await page.getByRole("link", { name: title }).count(), 0, "the library is still there");
};

async function served() {
  const [first, direct, old] = await Promise.all([get("/"), get("/home"), get("/", { headers: { cookie: "sb-old-auth-token=broken" } })]);
  assert.ok(isReady(first), "a first visit waits for the server");
  assert.ok(!isReady(old), "an old cookie gets the page of a stranger without a check");
  const head = (text) => ["<title>.*?</title>", '<meta name="description".*?>', '<link rel="canonical".*?>', '<meta property="og:image".*?>']
    .map((part) => text.match(part)?.[0].replace(/https?:\/\/[^/"]+\/?/, "/") ?? assert.fail(`no ${part}`));
  for (const { response, text } of [first, direct, old]) {
    assert.equal(response.status, 200);
    assert.match(text, /<h1[^>]*>Say it once\.<\/h1>/);
    assert.deepEqual(head(text), head(first.text));
  }
  assert.match(head(first.text)[2], /href="\/"/, "the address of the home page is not /");
  assert.ok(isReady(await get("/", { method: "HEAD" })));
  assert.ok(!isReady(await get("/", { method: "POST", body: new URLSearchParams({ a: "b" }) })), "a form goes to another page");
  assert.ok(!isReady(await get("/", { headers: { accept: "*/*", rsc: "1" } })), "the router keeps the page of a stranger");
  console.log("OK a first visit is ready, with the same words for search and sharing, and nothing else is sent there");
}

/** Everything by pressing, without loading the page again. */
async function inAndOut() {
  const ann = await makeUser();
  await addReport(ann, "Ann's video");
  const page = await (await open()).newPage();
  await page.goto(BASE);
  await page.getByRole("banner").getByRole("link", { name: "Sign in" }).click();
  await page.getByLabel("Email").fill(ann.email);
  await page.getByRole("textbox", { name: "Password" }).fill(ann.password);
  await button(page, "Sign in").click();
  await library(page, "Ann's video");
  await page.goBack();
  await library(page, "Ann's video"); // the page from before they signed in
  await page.goForward();
  await library(page, "Ann's video");

  await page.getByRole("button", { name: /, Account$/ }).click();
  await button(page, "Sign out").click();
  await home(page, "Ann's video");
  await page.goBack();
  await home(page, "Ann's video");
  await page.goForward();
  await home(page, "Ann's video");
  console.log("OK signing in and out changes the page at once, also with back and forward");
}

/** A guest gets their session while the page is open, as when they share. */
async function guest() {
  const gus = await makeAnonymous();
  await addReport(gus, "Gus's video");
  const context = await open();
  const page = await context.newPage();
  await page.goto(BASE);
  await page.getByRole("link", { name: "Record a video" }).first().click();
  await page.waitForURL("**/record");
  await page.waitForLoadState("networkidle"); // the router has asked for what is behind the logo
  await signIn(context, gus);
  await page.getByRole("link", { name: "Retake", exact: true }).click();
  await library(page, "Gus's video");

  // The browser's own back, to a page that it loaded before there was a session.
  const other = await open();
  const later = await other.newPage();
  await later.goto(BASE);
  await later.goto(`${BASE}/sign-in`);
  await signIn(other, gus);
  await later.goBack();
  await library(later, "Gus's video");
  console.log("OK a guest finds their videos behind the logo");
}

/** Signed in with the cookies there from the start. */
async function member() {
  const max = await makeUser();
  const { data: workspace, error } = await admin.rpc("create_workspace", { for_user: max.id, workspace_name: "Team", member_name: "Max", invite_token: randomUUID() });
  assert.equal(error, null);
  const report = await addReport(max, "In the team");
  check(await admin.from("reports").update({ workspace_id: workspace, maker_name: "Max" }).eq("id", report.id));
  const context = await open();
  await signIn(context, max);
  const page = await context.newPage();
  await page.goto(`${BASE}/?in=${workspace}`);
  await library(page, "In the team");
  await page.goto(`${BASE}/home`);
  await words(page).waitFor();
  await page.goto(BASE);
  await page.locator("[data-shell]").first().waitFor();
  console.log("OK a workspace has its address, and /home does no harm to someone who is signed in");
}

try {
  const results = await Promise.allSettled([served(), inAndOut(), guest(), member()]);
  const problems = results.filter((r) => r.status === "rejected").map((r) => r.reason);
  if (problems.length > 0) throw new AggregateError(problems, "first visit");
} finally {
  await browser.close();
  await cleanUp();
}
