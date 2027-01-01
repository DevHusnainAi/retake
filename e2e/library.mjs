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
    await page.locator("[inert]").waitFor({ state: "detached" });
    await page.getByRole("heading", { level: 1 }).waitFor();
    await page.waitForFunction(() => [...document.images].every((i) => i.complete || i.getBoundingClientRect().top > innerHeight));
    await page.screenshot({ path: `${SHOTS}/library-${name}-${size}.png` });
    const tab = page.locator("nav[aria-label=Filters] [aria-current]");
    const chosen = (await tab.count()) > 0 && (await tab.boundingBox());
    assert.ok(!chosen || chosen.x >= 0 && chosen.x + chosen.width <= options.viewport.width, `${name} ${size}: the chosen filter is cut off`);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(wide <= 0, `${name} ${size} scrolls sideways by ${wide} px`);
    await context.close();
  }));
};
/** The newest, which is large, and then the cards. */
const titles = (page) => page.locator("main article h2:not(dialog h2), main article h3").allTextContents();
const CARDS = "main li:has(article)";
/** Said below the greeting, and by a screen reader when it changes. */
const headline = (page, words) => page.getByRole("status").getByText(words, { exact: true }).waitFor();
const filter = (page, name) => page.getByRole("navigation", { name: "Filters" }).getByRole("link", { name });
/** All, needs you, before and after. One with nothing in it is not there, and one alone is not a choice. */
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
  await headline(page, "Eight videos.");
  assert.deepEqual(await counts(page), [8, 2, 4]);
  assert.equal(await page.getByRole("heading", { level: 1 }).count(), 1);
  await page.getByRole("heading", { name: /^Good (morning|afternoon|evening|night) ?\.$/, level: 1 }).waitFor();
  // The newest comes first.
  const all = await titles(page);
  assert.deepEqual(all, BUGS.map(([title]) => title).reverse());
  const boxes = await Promise.all((await page.locator(CARDS).all()).map((card) => card.boundingBox()));
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const card = (title) => page.locator("main article", { hasText: title });
  await card("Pay does nothing").hover();
  await button(card("Pay does nothing"), "Copy link").click();
  await button(page, "Link copied").waitFor();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /\/r\/[\w-]{32}$/);
  await card("discount code").getByText("Needs you", { exact: true }).waitFor();
  const big = card("Photos load sideways");
  await big.getByText("Needs you", { exact: true }).waitFor();
  // The line follows the mouse and goes back. The bug without a retake has none.
  const middle = () => big.locator("[data-held]").count();
  const picture = await big.getByRole("link").first().boundingBox();
  await page.mouse.move(picture.x + picture.width / 4, picture.y + 50);
  assert.equal(await middle(), 1);
  const cut = await big.locator("[data-held] > span").nth(1).boundingBox();
  assert.ok(Math.abs(cut.x - picture.x - picture.width / 4) < 3, "the line is not under the mouse");
  await page.mouse.move(2, 2);
  assert.equal(await middle(), 0);
  assert.equal(new Set(boxes.map((b) => b.x)).size, 4, "not 4 cards across");
  assert.equal(boxes.length, 7, "the newest is there twice, or a video is missing");
  assert.equal(await page.locator("main article").getByText("After", { exact: true }).count(), 4);

  let asked = 0;
  page.on("request", (request) => request.url().startsWith(`${BASE}/?show`) && asked++);
  const retaken = [BUGS[5][0], BUGS[3][0], BUGS[2][0], BUGS[0][0]];
  const needs = [BUGS[3][0], BUGS[1][0]];
  await filter(page, "Before and after").click();
  await page.waitForURL("**/?show=retaken");
  await headline(page, "Four videos recorded again.");
  assert.deepEqual(await titles(page), retaken);
  assert.equal(asked, 0, "a filter asked the server");
  await filter(page, "Needs you").click();
  await headline(page, "Two videos need you.");
  assert.deepEqual(await titles(page), needs);
  await page.reload();
  await headline(page, "Two videos need you.");
  // Before the list is there (not its loading shapes), Back goes to Next. That is right too.
  await page.waitForFunction(() => Object.keys(document.querySelector("main article a") ?? {}).some((key) => key.startsWith("__react")));
  assert.deepEqual(await titles(page), needs);
  asked = 0;
  page.on("request", (request) => (request.isNavigationRequest() || request.url().includes("show=")) && asked++);
  await page.goBack();
  await headline(page, "Four videos recorded again.");
  assert.equal((await titles(page)).length, 4);

  // At once after Back. Next's router must not take part, or it can wait for ever.
  for (const [name, title] of [["All", "Eight videos."], ["Needs you", "Two videos need you."], ["Before and after", "Four videos recorded again."]]) {
    await filter(page, name).click();
    await page.getByRole("status").getByText(title, { exact: true }).waitFor({ timeout: 5000 });
  }

  await sleep(500);
  assert.equal(asked, 0, "Back between filters asked the server");
  assert.equal(new URL(page.url()).search, "?show=retaken");

  const search = page.getByRole("searchbox");
  await search.fill("pay");
  await page.getByRole("heading", { name: "Nothing with “pay”." }).waitFor();
  await page.screenshot({ path: `${SHOTS}/library-no-matches.png` });
  assert.deepEqual(await counts(page), [8, 2, 4]);
  await filter(page, "All").click();
  await search.fill("burger");
  await page.getByText("Menu covers the logo").waitFor();
  assert.deepEqual(await titles(page), ["Menu covers the logo"]);
  await search.fill("nan cart");
  assert.deepEqual(await titles(page), ["Total shows $NaN in the cart"]);
  await search.fill("zzz");
  await headline(page, "No videos found.");
  await search.fill("");
  assert.equal((await titles(page)).length, 8);
  await page.goto(`${BASE}/?show=needs-you`);
  await headline(page, "Two videos need you.");
  await filter(page, "All").click();
  await headline(page, "Eight videos.");
  await page.locator(CARDS).first().getByRole("link").first().click();
  await page.waitForURL("**/r/**");
  await page.goBack();
  await headline(page, "Eight videos.");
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
    await button(page, `Workspace: ${now}. Switch`).press("Enter");
    await page.locator("#space").getByRole("link", { name }).press("Enter");
  };
  await page.locator("[inert] main").waitFor({ state: "detached" });
  await page.getByRole("link", { name: "Pay does nothing" }).waitFor();
  assert.equal(await page.locator("#space, nav[aria-label=Filters], input[type=search]").count(), 0, "shows what is not needed yet");
  await page.goto(`${BASE}/settings`);
  await page.getByRole("link", { name: "Create a workspace" }).waitFor();
  const workspace = check(await admin.rpc("create_workspace", {
    for_user: ann.id, workspace_name: "Mug shop", member_name: "Ann", invite_token: randomBytes(24).toString("base64url"),
  }));
  await page.goto(BASE);
  await goTo("My videos", "Mug shop");
  await page.waitForURL(`**/?in=${workspace}`);
  await headline(page, "Record your first video.");
  await page.getByRole("link", { name: "1 person in Mug shop. Members and invite" }).waitFor();
  await page.locator("#space").waitFor({ state: "hidden", timeout: 1000 });
  assert.deepEqual(await counts(page), []);
  await page.screenshot({ path: `${SHOTS}/library-empty-workspace.png` });
  await page.reload();
  await clockScreen(context);
  await page.getByRole("link", { name: "Record a video" }).click();
  await page.waitForURL(`**/record?workspace=${workspace}`);
  await begin(page, `/record?workspace=${workspace}`);
  await sleep(1000);
  await button(page, "Stop recording").click();
  await page.getByLabel("Title").fill("Recorded for everyone");
  await page.getByLabel("From").fill("Ann");
  await button(page, "Get the link").click();
  await page.waitForURL("**/r/**", { timeout: 40_000 });
  const saved = (await savedBy(context)).at(-1);
  const { workspace_id } = check(await admin.from("reports").select("workspace_id").eq("id", saved.report_id).single());
  assert.equal(workspace_id, workspace);
  await page.goto(`${BASE}/?in=${workspace}`);
  await page.getByText("Recorded for everyone").waitFor();
  await page.locator("main article").getByText("Ann", { exact: true }).waitFor();
  assert.deepEqual(await counts(page), []);
  await page.goto(`${BASE}/?in=${workspace}&show=retaken`);
  await headline(page, "One video."); // nothing was recorded again, so it shows them all
  await goTo("Mug shop", "My videos");
  await page.waitForURL(`${BASE}/`);
  await page.getByText("Pay does nothing").waitFor();
  assert.deepEqual(await counts(page), []);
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
  await guestPage.getByText("Only in this browser.").waitFor();
  await guestPage.screenshot({ path: `${SHOTS}/library-guest.png` });
  await button(guestPage, "Account").click();
  const keep = guestPage.locator("#account").getByRole("link", { name: "Keep your videos" });
  await keep.waitFor();
  assert.equal(await guestPage.getByText("Sign out").count(), 0);
  await keep.click();
  await guestPage.waitForURL("**/sign-up?next=/");
  await guestPage.getByText("keep the video you made here").waitFor();
  console.log("OK a guest can save the account");
}

/** The end of the top bar, on a phone only the face: who is here, Settings and Sign out. */
async function account() {
  const user = await makeUser();
  await addBug(user, "Pay does nothing");
  const context = await open({ viewport: { width: 1440, height: 600 } });
  await signIn(context, user);
  const page = await context.newPage();
  await page.goto(BASE);
  await page.locator("[inert] main").waitFor({ state: "detached" });
  const row = page.getByRole("button", { name: /, Account$/ });
  const menu = page.locator("#account");
  // Without a name it is the part before the @.
  assert.equal((await row.innerText()).split("\n").at(-1), user.email.split("@")[0]);
  for (const [width, height] of [[1440, 600], [820, 600], [390, 664]]) {
    await page.setViewportSize({ width, height });
    await row.press("Enter");
    await menu.getByText(user.email.split("@")[0], { exact: true }).waitFor();
    await menu.getByText(user.email, { exact: true }).waitFor();
    assert.deepEqual(await menu.locator("a, button").allInnerTexts(), ["Your videos", "Settings", "Sign out"]);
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
  await button(page, "Save").click();
  await page.getByText("Saved", { exact: true }).waitFor();
  await page.goBack();
  await row.getByText("Élodie", { exact: true }).waitFor();

  await row.click();
  await menu.getByText("Élodie", { exact: true }).waitFor();
  await context.setOffline(true);
  await button(page, "Sign out").click();
  await menu.getByText("Check your connection and try again.").waitFor();
  await context.setOffline(false);
  await button(page, "Sign out").click();
  await page.getByRole("heading", { name: "Say it once." }).waitFor();
  assert.equal(new URL(page.url()).pathname, "/");
  assert.equal((await context.cookies(BASE)).filter(({ name }) => name.includes("auth-token")).length, 0, "still signed in");
  console.log("OK the account menu, the name in it, and signing out");
}

/** Said until the video was opened, and never about an own comment. */
async function news() {
  const user = await makeUser();
  check(await admin.auth.admin.updateUserById(user.id, { user_metadata: { name: "Ann" } }));
  const { id } = await addBug(user, "Pay does nothing");
  await addBug(user, "A newer one"); // so that the first is a card
  const write = async (name, text = "Nice") => check(await admin.from("replies").insert({ report_id: id, name, text, seconds: 0, from_link: name !== "Ann" }));
  await write("Lena"); // from before this browser came here
  const context = await open();
  await signIn(context, user);
  const page = await context.newPage();
  const card = page.locator("main li article", { hasText: "Pay does nothing" });
  const isNew = card.getByText("New comment");
  const look = async () => {
    await page.goto(BASE);
    await card.getByText("Comments from Lena").waitFor();
    await sleep(300);
    return isNew.count();
  };
  assert.equal(await look(), 0, "an old comment is new");
  await write("Ann");
  await write("Omar", "👏");
  assert.equal(await look(), 0, "an own comment or a reaction is a new comment");
  await write("Omar");
  assert.equal(await look(), 1, "a comment of someone else is not new");
  await page.screenshot({ path: `${SHOTS}/library-news.png` });
  await card.getByRole("link").first().click();
  await page.waitForURL("**/r/**");
  await page.getByRole("region", { name: "Comments" }).waitFor();
  await write("Omar", "One more"); // while the video is open
  await page.goBack();
  await card.waitFor();
  assert.equal(await isNew.count(), 0, "it is still new after looking");
  assert.equal(await look(), 0);
  console.log("OK a new comment is said until the video was opened");
}

try {
  clip(2); // once, before several users need it
  const results = await Promise.allSettled([empty(), few(), filters(), workspaces(), guests(), account(), news()]);
  const problems = results.filter((r) => r.status === "rejected").map((r) => r.reason);
  if (problems.length > 0) throw new AggregateError(problems, "library");
} finally {
  await browser.close();
  await cleanUp();
}
