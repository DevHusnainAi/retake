// The library: counts, filters, search, places, its empty states, and a bug recorded into the workspace.
// Start the app first, then: node --env-file=.env.local e2e/library.mjs
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { stillPath } from "../lib/still-rules.ts";
import { addRecording, addReport, admin, BASE, button, check, cleanUp, clip, launch, makeAnonymous, makeUser, PHONE, savedBy, SHOTS, signIn } from "./cloud.mjs";
import { begin, clockScreen, sleep } from "./helpers.mjs";

const PICTURES = Object.fromEntries(["before", "after"].map((side) =>
  [side, readFileSync(new URL(`../public/landing/${side}.webp`, import.meta.url))]));
/** A picture for a recording that this check added without the app. */
const addStill = async ({ path }, side) =>
  check(await admin.storage.from("videos").upload(stillPath(path), PICTURES[side], { contentType: "image/jpeg" }));
const change = async (table, id, values) => check(await admin.from(table).update(values).eq("id", id));
const step = (label) => [{ id: "1", label, t: 1 }];

const { browser, open } = await launch();
const sizes = [
  ["desktop", { viewport: { width: 1440, height: 900 } }],
  ["tablet", { viewport: { width: 1024, height: 768 } }],
  ["phone", { ...PHONE, viewport: { width: 390, height: 664 } }],
  ["small", { ...PHONE, viewport: { width: 320, height: 568 } }],
];
/** The library of this user, as it looks on each screen. */
const look = async (user, name) => {
  await Promise.all(sizes.map(async ([size, options]) => {
    const context = await open(options);
    await signIn(context, user);
    const page = await context.newPage();
    await page.goto(BASE);
    await page.getByRole("navigation", { name: "Filters" }).waitFor();
    await page.waitForFunction(() => [...document.images].every((i) => i.complete || i.getBoundingClientRect().top > innerHeight));
    await page.screenshot({ path: `${SHOTS}/library-${name}-${size}.png` });
    const chosen = await page.locator("nav[aria-label=Filters] [aria-current]").boundingBox();
    assert.ok(chosen.x >= 0 && chosen.x + chosen.width <= options.viewport.width, `${name} ${size}: the chosen filter is cut off`);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(wide <= 0, `${name} ${size} scrolls sideways by ${wide} px`);
    await context.close();
  }));
};
const titles = (page) => page.locator("main article h2, main section h3").allTextContents();
const headline = (page, words) => page.getByRole("heading", { name: words, exact: true, level: 1 }).waitFor();
const filter = (page, name) => page.getByRole("navigation", { name: "Filters" }).getByRole("link", { name });
/** All, needs you, waiting, fixed. No number is a zero. */
const counts = async (page) => (await page.getByRole("navigation", { name: "Filters" }).getByRole("link").allInnerTexts())
  .map((words) => Number(words.match(/\d+/) ?? 0));

/** Short, because their videos are not played here. */
const addBug = async (user, title) => {
  const report = await addReport(user, title, 2, [0.2, 0.8, 1.4]);
  await addStill(report.bug, "before");
  return report;
};
// Oldest first. Their order in the list must come from what they need and their dates.
const BUGS = [
  ["Total shows $NaN in the cart", "fixed"],
  ["The discount code is accepted, but the price at the checkout stays the same until the whole page is loaded again", "claimed"],
  ["Menu covers the logo", "still_broken"],
  ["Photos load sideways", "unanswered"],
  ["Back button empties the cart", "open"],
  ["Search finds nothing", "fixed"],
  ["Email is sent twice", "open"],
  ["Pay does nothing", "open"],
];
const addEight = (user) => Promise.all(BUGS.map(async ([title, state], i) => {
  const report = await addBug(user, title);
  await change("reports", report.id, {
    created_at: new Date(Date.now() - (20 - i) * 86_400_000).toISOString(),
    ...(state === "claimed" && { fix_claimed_at: new Date().toISOString() }),
  });
  if (["fixed", "still_broken", "unanswered"].includes(state)) {
    const verdict = state === "unanswered" ? null : state;
    const retake = await addRecording(user, report.id, "retake", 2, [0.2, 0.8, 1.4], verdict);
    if (state !== "still_broken") await addStill(retake, "after"); // the other one is a plain frame
  }
  if (title.startsWith("Menu")) await change("recordings", report.bug.id, { steps: step("Open the burger menu") });
}));

async function empty() {
  await look(await makeUser(), "0");
}

async function few() {
  const user = await makeUser();
  await addBug(user, "Pay does nothing");
  await look(user, "1");
  const { id } = await addBug(user, "Email is sent twice");
  await addStill(await addRecording(user, id, "retake", 2, [0.2, 0.8, 1.4]), "after");
  await addBug(user, "Photos load sideways");
  await look(user, "3");
  await Promise.all(["Email", "Search", "Menu", "Logo", "Total"].map((what) => addBug(user, `${what} is broken`)));
  await look(user, "8-not-fixed");
}

async function filters() {
  const ann = await makeUser();
  await addEight(ann);
  await look(ann, "8");
  const context = await open({ viewport: { width: 1440, height: 900 } });
  await signIn(context, ann);
  const page = await context.newPage();
  await page.goto(BASE);
  await headline(page, "Two bugs need you.");
  assert.deepEqual(await counts(page), [8, 2, 4, 2]);
  const all = await titles(page);
  assert.deepEqual(all.slice(0, 4), ["Photos load sideways", BUGS[1][0], "Pay does nothing", "Email is sent twice"]);
  const boxes = await Promise.all((await page.locator("main section li").all()).map((card) => card.boundingBox()));
  // The first one that needs you is large, with what to do about it.
  const big = page.locator("main article");
  await big.getByText("Check the retake", { exact: true }).waitFor();
  assert.ok((await big.getByRole("link", { name: "Is it fixed?" }).getAttribute("href")).startsWith("/report/"));
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await button(page, "Copy link").click();
  await button(page, "Copied").waitFor();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /\/r\/[\w-]{32}$/);
  for (const [word, times] of [["Record a retake", 1], ["Still broken", 1], ["Waiting for a fix", 3], ["Fixed", 2]]) {
    assert.equal(await page.locator("main section li").getByText(word, { exact: true }).count(), times, word);
  }
  // The line follows the mouse and goes back. The bug without a retake has none.
  const middle = () => big.locator("[data-held]").count();
  const picture = await big.getByRole("link").first().boundingBox();
  await page.mouse.move(picture.x + picture.width / 4, picture.y + 50);
  assert.equal(await middle(), 1);
  const cut = await big.locator("[data-held] > span").nth(1).boundingBox();
  assert.ok(Math.abs(cut.x - picture.x - picture.width / 4) < 3, "the line is not under the mouse");
  await page.mouse.move(2, 2);
  assert.equal(await middle(), 0);
  assert.equal(new Set(boxes.map((b) => b.x)).size, 3, "not 3 cards across");
  assert.equal(await page.locator("main section li").getByText("After", { exact: true }).count(), 3);

  let asked = 0;
  page.on("request", (request) => request.url().startsWith(`${BASE}/?show`) && asked++);
  await filter(page, "Fixed").click();
  await page.waitForURL("**/?show=fixed");
  await headline(page, "Two bugs fixed.");
  assert.deepEqual(await titles(page), ["Search finds nothing", "Total shows $NaN in the cart"]);
  assert.equal(asked, 0, "a filter asked the server");
  await filter(page, "Needs you").click();
  await headline(page, "Two bugs need you.");
  assert.deepEqual(await titles(page), all.slice(0, 2));
  await page.reload();
  await headline(page, "Two bugs need you.");
  // Before the list is there (not its loading shapes), Back goes to Next. That is right too.
  await page.waitForFunction(() => Object.keys(document.querySelector("main article a") ?? {}).some((key) => key.startsWith("__react")));
  assert.deepEqual(await titles(page), all.slice(0, 2));
  asked = 0;
  page.on("request", (request) => (request.isNavigationRequest() || request.url().includes("show=")) && asked++);
  await page.goBack();
  await headline(page, "Two bugs fixed.");
  assert.equal((await titles(page)).length, 2);

  // At once after Back. Next's router must not take part, or it can wait for ever.
  for (const [name, title] of [["All", "Two bugs need you."], ["Waiting", "Four bugs waiting."], ["Fixed", "Two bugs fixed."]]) {
    await filter(page, name).click();
    await page.locator("h1", { hasText: title }).waitFor({ timeout: 5000 });
  }

  await sleep(500);
  assert.equal(asked, 0, "Back between filters asked the server");
  assert.equal(new URL(page.url()).search, "?show=fixed");

  const search = page.getByRole("searchbox");
  await search.fill("burger");
  await page.getByText("names of bugs and steps in “Fixed”").waitFor();
  await page.screenshot({ path: `${SHOTS}/library-no-matches.png` });
  assert.deepEqual(await counts(page), [8, 2, 4, 2]);
  await filter(page, "All").click();
  await page.getByText("Menu covers the logo").waitFor();
  assert.deepEqual(await titles(page), ["Menu covers the logo"]);
  await search.fill("nan cart");
  assert.deepEqual(await titles(page), ["Total shows $NaN in the cart"]);
  await search.fill("zzz");
  await headline(page, "No bugs found.");
  await search.fill("");
  assert.equal((await titles(page)).length, 8);
  await page.goto(`${BASE}/?show=open`);
  await headline(page, "Four bugs waiting.");
  await filter(page, "All").click();
  await headline(page, "Two bugs need you.");
  await page.locator("main section li").first().click();
  await page.waitForURL("**/report/**");
  await page.goBack();
  await headline(page, "Two bugs need you.");
  console.log("OK counts, filters, search, reload and back");
}

/** Its own list, its own counts, and a bug recorded into it. */
async function workspaces() {
  const ann = await makeUser();
  await addBug(ann, "Pay does nothing");
  const context = await open({ viewport: { width: 1440, height: 900 } });
  await signIn(context, ann);
  const page = await context.newPage();
  await page.goto(BASE);
  /** Opens the menu with the keyboard and goes there. */
  const goTo = async (now, name) => {
    await button(page, `Workspace: ${now}. Switch or create`).press("Enter");
    await page.locator("#space").getByRole("link", { name }).press("Enter");
  };
  await page.locator("[inert] nav").waitFor({ state: "detached" });
  await button(page, "Workspace: Mine. Switch or create").click();
  assert.deepEqual(await page.locator("#space").getByRole("link").allInnerTexts().then((all) => all.map((t) => t.trim().split("\n").at(-1))),
    ["Mine", "Create a workspace"]);
  await page.keyboard.press("Escape");
  await page.locator("#space").waitFor({ state: "hidden" });
  const workspace = check(await admin.rpc("create_workspace", {
    for_user: ann.id, workspace_name: "Mug shop", member_name: "Ann", invite_token: randomBytes(24).toString("base64url"),
  }));
  await page.goto(BASE);
  await goTo("Mine", "Mug shop");
  await page.waitForURL(`**/?in=${workspace}`);
  await headline(page, "Your bugs will show up here.");
  await page.getByRole("link", { name: "1 person in Mug shop. Members and invite" }).waitFor();
  await page.getByRole("link", { name: "Open the example" }).waitFor();
  assert.equal(await page.locator("#space").isVisible(), false, "the menu stays open");
  assert.deepEqual(await counts(page), [0, 0, 0, 0]);
  await page.screenshot({ path: `${SHOTS}/library-empty-workspace.png` });
  await page.reload();
  await clockScreen(context);
  await page.getByRole("link", { name: "Record a bug" }).click();
  await page.waitForURL(`**/record?workspace=${workspace}`);
  await begin(page, `/record?workspace=${workspace}`);
  await sleep(1000);
  await button(page, "Mark step").click();
  await sleep(1000);
  await button(page, "Stop").click();
  await page.waitForURL("**/edit/**");
  await page.getByLabel("Name of the bug").fill("Recorded for everyone");
  await page.getByLabel("Name of step 1").fill("Look");
  await button(page, "Save bug").click();
  await page.waitForURL("**/report/**", { timeout: 40_000 });
  const saved = (await savedBy(context)).at(-1);
  const { workspace_id } = check(await admin.from("reports").select("workspace_id").eq("id", saved.report_id).single());
  assert.equal(workspace_id, workspace);
  await page.goto(`${BASE}/?in=${workspace}`);
  await page.getByText("Recorded for everyone").waitFor();
  await page.locator("main article").getByText("Ann", { exact: true }).waitFor();
  assert.deepEqual(await counts(page), [1, 0, 1, 0]);
  await filter(page, "Fixed").click();
  await headline(page, "No bugs fixed.");
  await page.screenshot({ path: `${SHOTS}/library-empty-filter.png` });
  await goTo("Mug shop", "Mine");
  await page.waitForURL(`${BASE}/`);
  await page.getByText("Pay does nothing").waitFor();
  assert.deepEqual(await counts(page), [1, 0, 1, 0]);
  await look(ann, "workspace");
  await page.goto(`${BASE}/?in=${ann.id}`);
  await page.waitForURL(`${BASE}/`);
  console.log("OK the workspace has its own list, and a bug is recorded into it");
}

/** They can keep the account, and are not offered to sign out of it. */
async function guests() {
  const guest = await makeAnonymous();
  await addBug(guest, "A guest's bug");
  const theirs = await open();
  await signIn(theirs, guest);
  const guestPage = await theirs.newPage();
  await guestPage.goto(BASE);
  await button(guestPage, "Create an account").click();
  await guestPage.getByRole("dialog").getByLabel("Email").waitFor();
  await guestPage.screenshot({ path: `${SHOTS}/library-guest.png` });
  await button(guestPage, "Not now").click();
  await guestPage.getByRole("dialog").waitFor({ state: "hidden" });
  assert.equal(await button(guestPage, "Sign out").count(), 0);
  await guestPage.getByRole("link", { name: "Sign in" }).waitFor();
  console.log("OK a guest can save the account");
}

/** The row at the end of the sidebar, on a phone the round letter: who is here, Settings and Sign out. */
async function account() {
  const user = await makeUser();
  await addBug(user, "Pay does nothing");
  const context = await open({ viewport: { width: 1440, height: 600 } });
  await signIn(context, user);
  const page = await context.newPage();
  await page.goto(BASE);
  await page.locator("[inert] nav").waitFor({ state: "detached" });
  const row = page.getByRole("region", { name: "Account" }).getByRole("button", { name: user.email });
  const menu = page.locator("#account");
  // Without a name it is the part before the @.
  assert.deepEqual((await row.innerText()).split("\n").slice(-2), [user.email.split("@")[0], user.email]);
  for (const [width, height] of [[1440, 600], [820, 600], [390, 664]]) {
    await page.setViewportSize({ width, height });
    await row.press("Enter");
    await menu.getByText(user.email, { exact: true }).waitFor();
    await menu.evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)));
    const box = await menu.boundingBox();
    assert.ok(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height, `${width}: the menu is cut off`);
    assert.ok(await menu.evaluate((el) => el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth), `${width}: the menu scrolls`);
    await page.screenshot({ path: `${SHOTS}/library-account-${width}.png` });
    await page.keyboard.press("Tab");
    await page.keyboard.press("Escape");
    await menu.waitFor({ state: "hidden" });
    assert.ok(await row.evaluate((el) => el === document.activeElement), "the focus did not come back");
  }

  await page.setViewportSize({ width: 1440, height: 600 });
  await row.click();
  await menu.getByRole("link", { name: "Settings" }).click();
  await page.waitForURL("**/settings");
  await page.getByLabel("Your name").fill("Élodie");
  await button(page, "Save name").click();
  await page.getByText("Name saved.").waitFor();
  await page.goBack();
  await row.getByText("Élodie", { exact: true }).waitFor();

  await row.click();
  await menu.getByText("Élodie", { exact: true }).waitFor();
  await context.setOffline(true);
  await button(page, "Sign out").click();
  await menu.getByText("Check your connection and try again.").waitFor();
  await context.setOffline(false);
  await button(page, "Sign out").click();
  await page.getByRole("heading", { name: "Prove it’s fixed." }).waitFor();
  assert.equal(new URL(page.url()).pathname, "/");
  assert.equal((await context.cookies(BASE)).filter(({ name }) => name.includes("auth-token")).length, 0, "still signed in");
  console.log("OK the account menu, the name in it, and signing out");
}

try {
  clip(2); // once, before several users need it
  const results = await Promise.allSettled([empty(), few(), filters(), workspaces(), guests(), account()]);
  const problems = results.filter((r) => r.status === "rejected").map((r) => r.reason);
  if (problems.length > 0) throw new AggregateError(problems, "library");
} finally {
  await browser.close();
  await cleanUp();
}
