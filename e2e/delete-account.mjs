// Deleting an account takes everything of that person and nothing of anybody else.
// Only ever run on users that this file made.
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { addRecording, addReport, admin, BASE, button, check, cleanUp, filesOf, launch, makeAnonymous, makeUser, PHONE, SHOTS, signIn, stranger } from "./cloud.mjs";

const { browser, open } = await launch();
const videos = admin.storage.from("videos");
try {
  const invite = randomBytes(24).toString("base64url");
  const [ann, max, rob] = [await makeUser(), await makeUser(), await makeUser()];
  const workspaceId = check(await admin.rpc("create_workspace", {
    for_user: ann.id, workspace_name: "Team", member_name: "Ann", invite_token: invite,
  }));
  const join = async (user, member_name) =>
    check(await admin.rpc("join_workspace", { for_user: user.id, member_name, invite_token: invite }));
  const leave = async (user) => check(await admin.from("workspace_members").delete().eq("user_id", user.id));
  const inTeam = async (report, maker_name) =>
    check(await admin.from("reports").update({ workspace_id: workspaceId, maker_name }).eq("id", report.id));
  const reply = async (report, name) =>
    check(await admin.from("replies").insert({ report_id: report.id, name, text: "Seen", from_link: true, seconds: 1 }));
  const rows = async (table, column, value) => check(await admin.from(table).select("id").eq(column, value)).length;

  const [mine, shared, maxs, robs] = await Promise.all([
    addReport(ann, "Ann's own bug"), addReport(ann, "Ann's bug in the team"),
    addReport(max, "Max's bug"), addReport(rob, "Rob's bug"),
  ]);
  await join(max, "Max");
  await inTeam(shared, "Ann");
  await inTeam(robs, "Rob"); // from before Rob was removed
  await addRecording(ann, mine.id, "retake", 8, [1.5, 3, 5]);
  await addRecording(max, maxs.id, "retake", 8, [1.5, 3, 5]); // as if Ann had recorded it: it is in Max's folder
  await Promise.all([reply(mine, "Dev"), reply(maxs, "Ann")]);
  // More than one page of folders, and of files in a folder, sent the way the app does.
  const strays = Array.from({ length: 70 }, (_, i) => `${ann.id}/${i < 35 ? mine.id : randomUUID()}/${randomUUID()}.jpg`);
  for (let i = 0; i < strays.length; i += 14) {
    await Promise.all(strays.slice(i, i + 14).map(async (path) => {
      const { signedUrl } = check(await videos.createSignedUploadUrl(path));
      const sent = await fetch(signedUrl, { method: "PUT", headers: { "content-type": "image/jpeg" }, body: "x" });
      assert.equal(sent.status, 200);
    }));
  }
  // What an account can have besides videos: a photo, a key for a coding agent, people who watched.
  check(await videos.upload(`${ann.id}/photo.jpg`, Buffer.from([0xff, 0xd8, 0xff]), { contentType: "image/jpeg" }));
  assert.ok(check(await admin.rpc("create_agent_key", { for_owner: ann.id, key_name: "Agent", key_hash: randomBytes(32).toString("hex") })));
  check(await admin.from("watches").insert({ report_id: mine.id, watcher: randomUUID() }));
  const kept = async (table, column, value) =>
    check(await admin.from(table).select("*").eq(column, value)).length;
  const annsFiles = (await filesOf(ann.id)).length;
  assert.equal(annsFiles, 74);
  const others = async () => [
    await filesOf(max.id), await filesOf(rob.id), await rows("reports", "owner", max.id),
    await rows("recordings", "report_id", maxs.id), await rows("replies", "report_id", maxs.id),
  ];
  const before = await others();
  const untouched = async () => {
    assert.equal((await filesOf(ann.id)).length, annsFiles);
    assert.equal(await rows("reports", "owner", ann.id), 2);
    assert.ok(check(await admin.auth.admin.getUserById(ann.id)).user);
  };

  // The database function: not for people, and not for whoever made the example.
  const call = (client, token) => client.rpc("delete_account_data", { for_user: ann.id, example_token: token });
  assert.equal((await call(ann.client, "x")).error?.code, "42501");
  assert.equal((await call(stranger(), "x")).error?.code, "42501");
  assert.equal(check(await call(admin, mine.token)), "example");
  await untouched();
  console.log("OK the function refuses people, and the maker of the example");

  // Someone without an account has nothing to delete here.
  const guest = await open();
  await signIn(guest, await makeAnonymous());
  const without = await guest.newPage();
  await without.goto(`${BASE}/settings`);
  await without.getByRole("heading", { name: "Keep your videos." }).waitFor();
  assert.equal(await without.getByText("Delete account").count(), 0);
  console.log("OK a guest does not see it");

  const context = await open({ viewport: { width: 1440, height: 900 } });
  await signIn(context, ann);
  const page = await context.newPage();
  const shot = (name, of = page) => of.screenshot({ path: `${SHOTS}/delete-${name}.png` });
  const blocked = () => page.getByText("one other person is in it").waitFor();
  const dialog = page.getByRole("dialog", { name: "Delete your account?" });
  // The row comes first: the dialog's own button has the same name.
  const ask = (of = page) => button(of, "Delete account").first().click();
  const start = async (password) => {
    await dialog.getByLabel("Your password").fill(password);
    await button(dialog, "Delete account").click();
  };
  /** What this browser keeps: the name, and recordings that are not shared. */
  const inBrowser = () =>
    page.evaluate(async () => [
      localStorage.getItem("retake-name"),
      (await indexedDB.databases()).some(({ name }) => name === "retake"),
    ]);

  await page.goto(`${BASE}/settings`);
  await ask();
  await blocked();
  assert.equal(await dialog.getByLabel("Your password").count(), 0);
  assert.equal(await button(dialog, "Delete account").count(), 0);
  await shot("members");
  await button(dialog, "See the members").click();
  await page.waitForURL(`${BASE}/workspace`);
  await untouched();
  await page.goto(`${BASE}/settings`);

  // The page still thinks that Ann is alone when Max comes back.
  await leave(max);
  await page.reload();
  await ask();
  await dialog.getByText("This deletes your 2 videos with their links and comments, your photo, your AI keys and your drafts in this browser. It cannot be undone.").waitFor();
  await dialog.getByText("Your workspace “Team” goes too").waitFor();
  await dialog.getByText("Your comments and recordings on the videos of other people stay.").waitFor();
  await shot("warning");
  await dialog.getByLabel("Your password").fill("typed and left");
  await button(dialog, "Cancel").click();
  await dialog.waitFor({ state: "hidden" });
  await untouched();
  await ask();
  assert.equal(await dialog.getByLabel("Your password").inputValue(), "");
  await start("not the password");
  await page.getByText("Your current password is not right.").waitFor();
  await join(max, "Max");
  await start(ann.password);
  await blocked();
  await untouched();
  console.log("OK not with Cancel or a wrong password, and not while somebody else is in the workspace");

  const phone = await open({ ...PHONE, viewport: { width: 390, height: 664 } });
  await leave(max);
  await phone.addCookies(await context.cookies());
  const small = await phone.newPage();
  await small.goto(`${BASE}/settings`);
  await ask(small);
  await small.getByText("It cannot be undone").waitFor();
  await small.waitForTimeout(400); // it slides in
  assert.ok(await small.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "the page is too wide");
  const box = await small.getByRole("dialog").boundingBox();
  assert.ok(box.y >= 0 && box.y + box.height <= 664, "the dialog does not fit on a phone");
  await shot("phone", small);

  const { signedUrl } = check(await videos.createSignedUrl(shared.bug.path, 600));
  // The address of the page that says it is done empties nothing by itself.
  await page.goto(`${BASE}/`);
  await page.evaluate(() => localStorage.setItem("retake-name", "Ann"));
  await page.waitForFunction(async () => (await indexedDB.databases()).length > 0); // the home page opens it
  await page.goto(`${BASE}/settings/deleted`); // signed in: it leads away
  await page.waitForURL((url) => url.pathname !== "/settings/deleted");
  assert.deepEqual(await inBrowser(), ["Ann", true]);

  await page.goto(`${BASE}/settings`);
  await ask();
  await dialog.getByLabel("Your password").fill(ann.password);
  await dialog.getByLabel("Your password").press("Enter");
  await button(dialog, "Deleting…").waitFor();
  await page.waitForURL(`${BASE}/settings/deleted`);
  await page.getByRole("heading", { name: "Your account is deleted" }).waitFor();
  await shot("done");
  assert.equal((await context.cookies()).filter(({ name }) => name.includes("auth-token")).length, 0);
  await page.waitForFunction(() => localStorage.getItem("retake-name") === null);
  assert.deepEqual(await inBrowser(), [null, false]);

  assert.deepEqual(await filesOf(ann.id), []);
  assert.deepEqual(check(await videos.list(ann.id)), []);
  assert.notEqual((await fetch(signedUrl)).status, 200, "a video still plays");
  assert.equal(await rows("reports", "owner", ann.id), 0);
  for (const report of [mine, shared]) assert.equal(await rows("recordings", "report_id", report.id), 0);
  assert.equal(await rows("replies", "report_id", mine.id), 0);
  assert.equal(await rows("workspaces", "id", workspaceId), 0);
  assert.equal(await kept("workspace_invites", "workspace_id", workspaceId), 0);
  assert.equal(await kept("agent_keys", "owner", ann.id), 0);
  assert.equal(await kept("watches", "report_id", mine.id), 0);
  assert.equal((await admin.auth.admin.getUserById(ann.id)).error?.status, 404);
  assert.ok((await stranger().auth.signInWithPassword(ann)).error);
  await page.goto(`${BASE}/r/${mine.token}`);
  assert.ok(!(await page.locator("body").innerText()).includes("Ann's own bug"), "the link still works");
  console.log("OK nothing is left of the account");

  assert.deepEqual(await others(), before);
  const back = check(await rob.client.from("reports").select("title, workspace_id, maker_name"));
  assert.deepEqual(back, [{ title: "Rob's bug", workspace_id: null, maker_name: null }]);
  console.log("OK everything of other people is still there, and a removed person has their bug back");
} finally {
  await browser.close();
  await cleanUp();
}
