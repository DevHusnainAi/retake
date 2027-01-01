// Two people have the same bug open: what one side does appears on the other without a refresh, and never
// stops a video, moves what someone reads or loses what they type.
// Start the app first, then: node --env-file=.env.local e2e/live-updates.mjs
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { addRecording, addReport, admin, BASE, button, check, cleanUp, launch, makeUser, PHONE, SHOTS, signIn } from "./cloud.mjs";

const { browser, open: openPlain } = await launch();
/** A slow answer can take one more round. */
const open = async (options) => {
  const context = await openPlain(options);
  context.setDefaultTimeout(25_000);
  return context;
};
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const update = async (id, change) => check(await admin.from("reports").update(change).eq("id", id));
const reply = async (id, text) =>
  check(await admin.from("replies").insert({ report_id: id, name: "Sam", text, from_link: true }));
/** As if someone comes back to the tab: it asks at once. */
const comeBack = (page) => page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
const play = async (page) => {
  await page.waitForFunction(() => document.querySelector("video")?.readyState >= 3);
  await page.evaluate(() => {
    window.__video = document.querySelector("video");
    window.__src = window.__video.src;
    window.__video.loop = true;
    window.__stops = 0;
    for (const event of ["pause", "emptied"]) window.__video.addEventListener(event, () => window.__stops++);
  });
  await button(page, "Play").click();
  await page.waitForFunction(() => window.__video.currentTime > 0.2);
};
const stillPlays = async (page) => assert.deepEqual(
  await page.evaluate(() => [window.__video.isConnected, window.__video.paused, window.__video.src === window.__src, window.__stops]),
  [true, false, true, 0]);
const field = (page) => page.getByRole("textbox", { name: /^Comment at/ });
/** What the message lies on: titles, statuses and things to press. */
const covered = (page) => page.evaluate(() => {
  const message = document.querySelector("[data-room]").getBoundingClientRect();
  return [...document.querySelectorAll("header *, h1, h2, h3, button, a, input, textarea, main p")]
    .filter((element) => !element.closest("[data-room]") && element.checkVisibility())
    .filter((element) => {
      const { top, bottom, height } = element.getBoundingClientRect();
      return height && bottom > message.top + 1 && top < message.bottom - 1;
    })
    .map((element) => element.outerHTML.slice(0, 80));
});
const topOf = async (page, locator) => (await locator.boundingBox()).y;

async function people() {
  const maker = await makeUser();
  const bug = await addReport(maker, "The discount code breaks the total", 8);
  const owner = await open({ viewport: { width: 1280, height: 700 } });
  await signIn(owner, maker);
  const developer = await open({ ...PHONE, viewport: { width: 390, height: 664 } });
  return { maker, bug, owner: await owner.newPage(), developer: await developer.newPage(), phone: developer };
}

async function updates() {
  const { maker, bug, owner, developer } = await people();
  await Promise.all([owner.goto(`${BASE}/report/${bug.id}`), developer.goto(`${BASE}/r/${bug.token}`)]);
  await Promise.all([owner, developer].map(play));
  // By itself.
  await reply(bug.id, "Which browser?");
  await Promise.all([owner, developer].map((page) => page.getByText("Which browser?").waitFor()));
  await Promise.all([owner, developer].map(stillPlays));

  await update(bug.id, { fix_claimed_at: new Date().toISOString() });
  await Promise.all([owner, developer].map(comeBack));
  await owner.getByText("Changed", { exact: true }).waitFor();
  await Promise.all([owner, developer].map(stillPlays));
  console.log("OK a reply and \"I changed it\" appear on both sides, and the videos play on");

  // While someone writes a comment on the video page, nothing of it gets lost.
  const comment = developer.getByRole("textbox", { name: /^Comment at/ });
  await comment.fill("Half a com");
  await reply(bug.id, "Chrome too.");
  await comeBack(developer);
  await developer.getByText("Chrome too.").waitFor();
  assert.equal(await comment.inputValue(), "Half a com");
  assert.ok(await comment.evaluate((element) => element === document.activeElement));
  await comment.fill("");
  await developer.getByRole("heading", { level: 1 }).tap();
  await play(developer);

  // The same on the page of the maker: the field stays where it is, with its text.
  const phone = await open({ ...PHONE, viewport: { width: 390, height: 664 } });
  const typing = await phone.newPage();
  await signIn(phone, maker);
  await typing.goto(`${BASE}/report/${bug.id}`);
  await typing.waitForFunction(() => document.querySelector("video")?.readyState >= 3);
  await typing.getByRole("button", { name: /Step number 2/ }).last().tap();
  await field(typing).fill("Half a rep");
  await field(typing).evaluate((element) => element.scrollIntoView({ block: "center" }));
  await sleep(300);
  // Something new right above the field, and then far above it.
  for (const [change, says] of [
    [() => reply(bug.id, "It is Firefox."), "It is Firefox."],
    [() => update(bug.id, { fix_claimed_at: null }), "Waiting"],
  ]) {
    const before = await topOf(typing, field(typing));
    await change();
    await reply(bug.id, `After: ${says}`); // clearing a claim alone is not part of the story
    await comeBack(typing);
    await typing.getByText(says, { exact: true }).waitFor();
    await sleep(400);
    const moved = (await topOf(typing, field(typing))) - before;
    assert.ok(Math.abs(moved) < 2, `the field moved by ${moved} px`);
  }
  assert.equal(await field(typing).inputValue(), "Half a rep");
  assert.ok(await field(typing).evaluate((element) => element === document.activeElement));

  // A retake changes the player, so it waits until someone wants it.
  const before = await topOf(typing, field(typing));
  const retake = await addRecording(maker, bug.id, "retake", 6, [1, 2, 4]);
  await Promise.all([owner, developer, typing].map(comeBack));
  await Promise.all([owner, developer, typing].map((page) => page.getByText("There is a new recording.").waitFor()));
  await Promise.all([owner, developer].map(stillPlays));
  for (const page of [owner, developer]) assert.deepEqual(await covered(page), [], "the message covers something");
  // Someone who types keeps their place, and gets the message when they are done.
  assert.ok(Math.abs((await topOf(typing, field(typing))) - before) < 2, "the message moved the field");
  assert.equal(await typing.locator("[data-room]").count(), 0);
  await typing.getByRole("heading", { name: /^Comments/ }).tap();
  await typing.locator("[data-room]").waitFor();
  assert.ok((await topOf(typing, field(typing))) > before + 40, "the message has no room of its own");
  await Promise.all([owner.screenshot({ path: `${SHOTS}/live-owner.png` }), typing.screenshot({ path: `${SHOTS}/live-phone.png` })]);
  await Promise.all([owner, developer, typing].map((page) => button(page, "Show it").click()));
  await Promise.all([owner, developer, typing].map((page) => page.locator("video").nth(1).waitFor()));
  await owner.getByText("Is this one better?").waitFor();
  assert.equal(await field(typing).inputValue(), "Half a rep");
  await typing.getByRole("textbox", { name: "Comment at 0:03" }).waitFor();
  assert.equal(await owner.getByText("There is a new recording.").count(), 0);
  console.log("OK a new retake waits for a press, and the text and its moment are still there");

  check(await admin.from("recordings").update({ verdict: "fixed", verdict_at: new Date().toISOString() }).eq("id", retake.id));
  await play(developer);
  await comeBack(developer);
  await developer.getByText("Before and after are in the video.").first().waitFor();
  assert.ok(await developer.evaluate(() => window.__video.isConnected && window.__video.src === window.__src));
  console.log("OK the result appears");
}

async function endings() {
  const { bug, owner, developer, phone } = await people();
  await developer.goto(`${BASE}/r/${bug.token}`);
  await play(developer);
  await update(bug.id, { link_on: false });
  await comeBack(developer);
  await developer.getByText("This link was turned off, or the video was deleted.").waitFor();
  await stillPlays(developer);
  await developer.screenshot({ path: `${SHOTS}/live-off.png` });
  await update(bug.id, { link_on: true });
  await comeBack(developer);
  await developer.getByText("This link was turned off").waitFor({ state: "detached" });

  // Without a connection nothing is said, and then it goes on.
  await phone.setOffline(true);
  await comeBack(developer);
  await sleep(500);
  await reply(bug.id, "Written while they were offline");
  assert.equal(await developer.locator("[data-room]").count(), 0);
  await stillPlays(developer);
  await phone.setOffline(false);
  await comeBack(developer);
  await developer.getByText("Written while they were offline").waitFor();

  // Not in a tab that nobody sees. And nothing new means nothing but the small question.
  const asked = [];
  developer.on("request", (request) => request.url().startsWith(BASE) && asked.push(new URL(request.url()).pathname));
  await developer.evaluate(() => Object.defineProperty(document, "hidden", { configurable: true, value: true }));
  await sleep(11_000);
  assert.deepEqual(asked, []);
  await developer.evaluate(() => delete document.hidden);
  await sleep(11_000);
  assert.deepEqual([...new Set(asked)], [`/r/${bug.token}/version`]);
  assert.ok(asked.length <= 2);

  await owner.goto(`${BASE}/report/${bug.id}`);
  check(await admin.from("reports").delete().eq("id", bug.id));
  await comeBack(owner);
  await owner.getByText("This video was deleted, or you can’t open it any more.").waitFor();
  console.log("OK a link that is off says so, and a lost connection or a hidden tab stays quiet");
}

async function access() {
  const [maker, member, stranger] = await Promise.all([makeUser(), makeUser(), makeUser()]);
  const bug = await addReport(maker, "Private");
  const invite = randomBytes(24).toString("base64url");
  const workspace = check(await admin.rpc("create_workspace", { for_user: maker.id, workspace_name: "Team", member_name: "Ana", invite_token: invite }));
  check(await admin.rpc("join_workspace", { for_user: member.id, member_name: "Ben", invite_token: invite }));
  await update(bug.id, { workspace_id: workspace, maker_name: "Ana" });
  const ask = async (user, path) => {
    const context = await open();
    if (user) await signIn(context, user);
    const answer = await context.request.get(BASE + path);
    const body = await answer.text();
    await context.close();
    return [answer.status(), body];
  };
  const mine = `/report/${bug.id}/version`;
  const link = `/r/${bug.token}/version`;
  for (const user of [maker, member]) {
    const [status, body] = await ask(user, mine);
    assert.equal(status, 200);
    assert.deepEqual(Object.keys(JSON.parse(body)), ["version", "retakes"]);
  }
  assert.equal((await ask(null, link))[0], 200);
  const nothing = [404, ""];
  check(await admin.from("workspace_members").delete().eq("user_id", member.id));
  await update(bug.id, { link_on: false });
  for (const [who, path] of [[stranger, mine], [null, mine], [member, mine], [null, link], [maker, link], [maker, "/report/x/version"], [null, "/r/x/version"]])
    assert.deepEqual(await ask(who, path), nothing, path);
  console.log("OK a stranger, a removed member and a link that is off get nothing");
}

try {
  const results = await Promise.allSettled([updates(), endings(), access()]);
  for (const { reason } of results) if (reason) console.error(reason);
  assert.ok(results.every((result) => result.status === "fulfilled"));
} finally {
  await browser.close();
  await cleanUp();
}
