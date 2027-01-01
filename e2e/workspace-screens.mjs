// The screens of a workspace: create, invite, join, switch, remove, and what a removed member still has.
// The rules behind them are in workspaces.mjs. Start the app first, then:
// node --env-file=.env.local e2e/workspace-screens.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { addRecording, addReport, admin, BASE, button, check, cleanUp, launch, makeAnonymous, makeUser, PHONE, remember, savedBy, SHOTS, signIn, userIn } from "./cloud.mjs";
import { begin, clockScreen, dbAll, sleep } from "./helpers.mjs";

const { browser, open } = await launch();
const WIDE = { viewport: { width: 1440, height: 900 } };
const link = (page, name) => page.getByRole("link", { name });
/** Opens the menu with "My videos" and the workspace. */
const places = async (page) => {
  await page.getByRole("button", { name: /^Workspace: / }).click();
  return page.locator("#space");
};
const person = async (user, options = WIDE) => {
  const context = await open(options);
  if (user) await signIn(context, user);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  return { context, page: await context.newPage() };
};
/** The page as it is now, on a computer and on two phones. */
const shot = async (page, name) => {
  for (const [size, width, height] of [["desktop", 1440, 900], ["phone", 390, 664], ["small", 320, 568]]) {
    await page.setViewportSize({ width, height });
    await page.screenshot({ path: `${SHOTS}/${name}-${size}.png` });
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(wide <= 0, `${name} ${size} scrolls sideways by ${wide} px`);
  }
  await page.setViewportSize(WIDE.viewport);
};
const signUp = async (page) => {
  await page.getByLabel("Email").fill(`retake-${randomUUID()}@example.com`);
  await page.getByRole("textbox", { name: "Password" }).fill(randomUUID());
  await button(page, "Create account").click();
};
/** The page shows an answer at once. This waits until it is saved. */
const saves = async (page, name) => {
  const response = page.waitForResponse((r) => r.request().headers()["next-action"]);
  await button(page, name).click();
  await (await response).finished();
};
const title = (page, name) => page.getByRole("heading", { name, exact: true }).waitFor();
/** What the library says below its greeting. */
const says = (page, words) => page.getByRole("status").getByText(words, { exact: true }).waitFor();

try {
  // A guest creates an account first, comes back to this step, and keeps their bug.
  const guest = await makeAnonymous();
  await addReport(guest, "A guest's bug", 2, [0.2, 0.8]);
  const { context: ownerContext, page: owner } = await person(guest);
  await owner.goto(BASE);
  await says(owner, "One video.");
  await shot(owner, "library-no-workspace");
  await owner.goto(`${BASE}/workspace`); // the way for someone with an account is in Settings
  await owner.waitForURL("**/sign-in?next=/workspace&new=1");
  await signUp(owner);
  await owner.waitForURL("**/workspace");
  await title(owner, "Create a workspace");
  await shot(owner, "create");
  await owner.getByLabel("Workspace name").fill("Mug shop");
  await owner.getByLabel("Your name").fill("Olive");
  // Without a connection it says so, and what was typed stays.
  await ownerContext.setOffline(true);
  await button(owner, "Create workspace").click();
  await owner.getByText("That did not work. Check your connection").waitFor();
  await ownerContext.setOffline(false);
  await button(owner, "Create workspace").click();
  await title(owner, "Mug shop");
  assert.equal((await userIn(ownerContext)).id, guest.id);
  console.log("OK a guest gets an account, and then a workspace");

  await owner.getByText("Only you so far.").waitFor();
  await button(owner, "Copy invite link").click();
  await button(owner, "Link copied").waitFor();
  const first = await owner.evaluate(() => navigator.clipboard.readText());
  assert.match(first, new RegExp(`^${new URL(BASE).origin}/join/[\\w-]{32}$`));
  assert.equal(await owner.getByLabel("Invite link", { exact: true }).inputValue(), first);
  await button(owner, "Reset link").click();
  await owner.getByRole("dialog", { name: "Make a new invite link?" }).waitFor();
  await sleep(300);
  await shot(owner, "reset");
  await button(owner, "Keep it").click();
  assert.equal(await owner.getByLabel("Invite link", { exact: true }).inputValue(), first);
  await button(owner, "Reset link").click();
  await button(owner, "Make a new link").click();
  await owner.waitForFunction((old) => document.querySelector("[aria-label='Invite link']").value !== old, first);
  const invite = await owner.getByLabel("Invite link", { exact: true }).inputValue();
  console.log("OK the invite link is copied, and reset after a question");

  // Someone without an account: first the old link, then the new one.
  const { context: memberContext, page: member } = await person(null);
  await member.goto(first);
  await title(member, "This invite link does not work any more");
  await shot(member, "join-old");
  await member.goto(invite);
  await title(member, "Join Mug shop");
  await shot(member, "join-stranger");
  await link(member, "Create an account").click();
  await member.waitForURL("**/sign-in?next=/join/**");
  await signUp(member);
  await member.waitForURL(invite);
  remember((await userIn(memberContext)).id);
  await member.getByLabel("Your name").fill("Max");
  await shot(member, "join");
  await button(member, "Join Mug shop").click();
  await member.waitForURL("**/?in=*");
  const workspace = new URL(member.url()).searchParams.get("in");
  await link(member, "2 people in Mug shop").waitFor();
  await member.goto(invite);
  await title(member, "You are in Mug shop");
  await link(member, "Open Mug shop").click();
  await member.waitForURL(`**/?in=${workspace}`);

  // Someone with an account signs in, and is in another workspace already.
  const otto = await makeUser();
  check(await admin.rpc("create_workspace", { for_user: otto.id, workspace_name: "Tea shop", member_name: "Otto", invite_token: randomUUID().replaceAll("-", "") }));
  const { page: other } = await person(otto);
  await other.goto(invite);
  await title(other, "You are already in Tea shop");
  await shot(other, "join-other");
  await link(other, "Open Tea shop").waitFor();
  console.log("OK join: stranger, old link, already in it, already in another one");

  // A bug of the owner in the workspace. The member watches, replies, records a retake and answers.
  const bug = await addReport(guest, "Total shows $NaN", 2, [0.2, 0.8]);
  check(await admin.from("reports").update({ workspace_id: workspace, maker_name: "Olive" }).eq("id", bug.id));
  await member.goto(`${BASE}/?in=${workspace}`);
  await member.locator("main article").getByText("Olive", { exact: true }).waitFor();
  await link(member, "Total shows $NaN").click();
  await member.waitForURL(`**/r/${bug.token}`);
  await member.waitForFunction(() => document.querySelector("video")?.readyState >= 2);
  const reply = member.getByRole("form", { name: "Write a comment" });
  await reply.getByRole("textbox").last().fill("I see it too");
  await saves(member, "Comment");
  await member.getByRole("region", { name: "Comments" }).getByText("I see it too").waitFor();
  const retake = await addRecording(guest, bug.id, "retake", 2, [0.2, 0.8]);
  await member.reload();
  await member.getByRole("region", { name: "Comments" }).getByText("I see it too").waitFor();
  await saves(member, "Yes, it’s done");
  await member.getByText("Done", { exact: true }).first().waitFor();
  assert.equal(check(await admin.from("recordings").select("verdict").eq("id", retake.id).single()).verdict, "fixed");
  assert.equal(await button(member, "More").count(), 0, "a member can manage");
  assert.equal(await member.getByRole("button", { name: /^Delete the comment/ }).count(), 0, "a member can delete a comment");
  await shot(member, "member-bug");
  await member.goto(`${BASE}/report/${bug.id}/retake`);
  await member.getByRole("button", { name: /Choose|Start|Share/ }).first().waitFor();
  console.log("OK a member watches, replies and gives the result, and cannot manage");

  // Both places, on a computer and on a phone.
  await member.goto(`${BASE}/workspace`);
  await title(member, "Mug shop");
  assert.equal(await member.getByLabel("Invite link", { exact: true }).count() + (await button(member, "Remove Olive").count()), 0);
  await shot(member, "members-member");
  const { context: phoneContext, page: phone } = await person(null, { ...PHONE, viewport: { width: 390, height: 664 } });
  await phoneContext.addCookies(await ownerContext.cookies());
  await phone.goto(BASE);
  await phone.getByText("A guest's bug").waitFor();
  await link(await places(phone), "Mug shop").tap();
  await phone.getByText("Total shows $NaN").waitFor();
  await phone.screenshot({ path: `${SHOTS}/switch-phone.png` });
  await phone.getByRole("main").getByRole("link", { name: "2 people in Mug shop. Members and invite" }).tap();
  await title(phone, "Mug shop");
  await phone.goBack();
  await link(await places(phone), "My videos").tap();
  await phone.getByText("A guest's bug").waitFor();
  await owner.goto(`${BASE}/?in=${workspace}`);
  await owner.getByText("Total shows $NaN").waitFor();
  await shot(owner, "library-workspace");
  console.log("OK switching between Mine and the workspace");

  // The member has a bug that is not saved, and is removed.
  await clockScreen(memberContext);
  await begin(member, `/record?workspace=${workspace}`);
  await sleep(1000);
  await button(member, "Stop recording").click();
  await member.waitForURL("**/edit/**");
  await member.getByLabel("Title").fill("Mugs are too small");
  await member.getByLabel("From").fill("Max");
  await owner.goto(`${BASE}/workspace`);
  await shot(owner, "members-owner");
  await button(owner, "Remove Max").click();
  await owner.getByRole("dialog", { name: "Remove Max?" }).waitFor();
  await sleep(300); // it has come in
  await shot(owner, "remove");
  await owner.getByRole("dialog").getByRole("button", { name: "Remove" }).click();
  await owner.getByText("Only you so far.").waitFor();
  assert.notEqual(await owner.getByLabel("Invite link", { exact: true }).inputValue(), invite);

  await button(member, "Get the link").click();
  await member.getByText("You are not in this workspace any more.").waitFor({ timeout: 40_000 });
  for (const [size, width, height] of [["desktop", 1440, 900], ["phone", 390, 664]]) {
    await member.setViewportSize({ width, height });
    await member.screenshot({ path: `${SHOTS}/removed-save-${size}.png`, fullPage: true });
  }
  const before = (await savedBy(memberContext)).length;
  assert.equal(before, 0, "saved in Mine by itself");
  await button(member, "Get the link").click();
  await member.waitForURL("**/r/**", { timeout: 40_000 });
  const saved = (await savedBy(memberContext)).at(-1);
  assert.equal(check(await admin.from("reports").select("workspace_id").eq("id", saved.report_id).single()).workspace_id, null);
  assert.equal((await dbAll(member, "drafts")).length, 0);
  console.log("OK a removed member saves an unsaved bug in Mine, when they ask for it");

  // Outsider and removed member: no list, no bug, no way back in with the old link.
  for (const [who, page, headline] of [
    ["removed member", member, "One video."],
    ["outsider", other, "Record your first video."],
  ]) {
    await page.goto(`${BASE}/?in=${workspace}`);
    await page.waitForURL(`${BASE}/`);
    await says(page, headline);
    assert.equal(await page.getByText("Total shows $NaN").count(), 0, `${who} sees the bug`);
    await page.goto(`${BASE}/report/${bug.id}`);
    await page.getByText("This video is not here").waitFor();
    assert.equal(await page.locator("video").count(), 0, `${who} sees a video`);
    await page.goto(invite);
    await title(page, "This invite link does not work any more");
  }
  await member.goto(`${BASE}/workspace`);
  await title(member, "Create a workspace");
  assert.equal(await member.getByLabel("Your name").inputValue(), "Max");
  console.log("OK the outsider and the removed member see nothing");

  // Leaving. An owner can only delete a workspace without videos.
  await owner.goto(`${BASE}/workspace`);
  await owner.getByText("You can delete this workspace when there are no videos in it.").waitFor();
  const again = await owner.getByRole("textbox", { name: "Invite link" }).inputValue();
  await member.goto(again);
  await button(member, "Join Mug shop").click();
  await member.waitForURL(`**/?in=${workspace}`);
  await member.goto(`${BASE}/workspace`);
  await button(member, "Leave this workspace").click();
  await member.getByRole("dialog").getByRole("button", { name: "Leave" }).click();
  await member.waitForURL(`${BASE}/`);
  assert.equal(check(await admin.from("workspace_members").select("name").eq("workspace_id", workspace)).length, 1);
  await other.goto(`${BASE}/workspace`);
  await button(other, "Delete this workspace").click();
  // A video that came in the meantime: the database refuses it, and the page says so.
  const late = await addReport(otto, "Late", 2, [0.2]);
  const tea = check(await admin.from("workspaces").select("id").eq("owner", otto.id).single()).id;
  check(await admin.from("reports").update({ workspace_id: tea, maker_name: "Otto" }).eq("id", late.id));
  await button(other, "Delete workspace").click();
  await other.getByText("There is a video in this workspace.").waitFor();
  check(await admin.from("reports").delete().eq("id", late.id));
  await button(other, "Delete workspace").click();
  await other.waitForURL(`${BASE}/`);
  assert.equal(check(await admin.from("workspaces").select("id").eq("id", tea)).length, 0);
  console.log("OK a member leaves, and only an empty workspace is deleted");
} finally {
  await browser.close();
  await cleanUp();
}
