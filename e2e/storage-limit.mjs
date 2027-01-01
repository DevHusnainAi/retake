// 250 MB for each person, kept by the server. Needs an app of its own with a small limit:
//   STORAGE_LIMIT_MB=8 npx next dev -p 3132, and:
//   BASE_URL=http://localhost:3132 node --env-file=.env.local e2e/storage-limit.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { admin, BASE, button, check, clip, filesOf, makeUser, SHOTS } from "./cloud.mjs";
import { begin, clockScreen, dbAll, sleep } from "./helpers.mjs";
import { withServer } from "./server.mjs";

const MB = 1024 * 1024;
const video = clip(8);
const recording = (more) => ({
  id: randomUUID(), reportId: randomUUID(), kind: "bug", title: "A bug", duration: 8, steps: [{ id: "1", label: "Pay", t: 1 }], ...more,
});
/** A real video, made as heavy as needed: an empty box in an mp4 changes nothing. */
const heavy = (bytes) => {
  const box = Buffer.alloc(bytes - video.length);
  box.writeUInt32BE(box.length);
  box.write("free", 4);
  return Buffer.concat([video, box]);
};
const put = async (url, body) =>
  assert.equal((await fetch(url, { method: "PUT", body, headers: { "content-type": "video/mp4" } })).status, 200);
const used = async (id) => check(await admin.rpc("storage_used", { for_user: id }));

await withServer("storage", async (person) => {
  assert.ok(video.length < 4 * MB, "the test video is too heavy for this limit");
  const ann = await person(await makeUser());
  const save = async (it, bytes, said = bytes) => {
    const started = await ann.call("startUpload", it, said);
    if (!started.uploadUrl) return started;
    await put(started.uploadUrl, heavy(bytes));
    return ann.call("finishUpload", it);
  };

  const first = recording();
  assert.deepEqual(await save(first, 5 * MB), { saved: true });
  assert.equal(await used(ann.id), 5 * MB);

  // Said before anything is uploaded.
  const second = recording();
  const { error } = await save(second, 4 * MB);
  assert.match(error, /^You have no room left: 5 of 8 MB used, and this recording needs 4 MB\. Delete a bug/);
  assert.equal((await filesOf(ann.id)).length, 1);
  console.log("OK a recording that does not fit is refused before the upload");

  // A browser that lies about the size, and two uploads that each fit alone.
  assert.match((await save(second, 4 * MB, 1)).error, /no room left/);
  const [a, b] = [recording(), recording()];
  await ann.call("deleteReport", first.reportId);
  // The refused file still counts for three hours, and the same recording takes its place.
  assert.equal(await used(ann.id), 4 * MB);
  assert.deepEqual(await save(second, 4 * MB), { saved: true });
  const urls = await Promise.all([a, b].map((it) => ann.call("startUpload", it, 4 * MB)));
  await Promise.all(urls.map(({ uploadUrl }) => put(uploadUrl, heavy(4 * MB))));
  for (const it of [a, b]) assert.match((await ann.call("finishUpload", it)).error, /no room left/);
  assert.equal(check(await admin.from("reports").select("id").eq("owner", ann.id)).length, 1);
  console.log("OK a wrong size and many uploads at once do not get around it");

  // A teammate's retake takes the room of whoever made the bug, and says so.
  const ben = await person(await makeUser());
  check(await admin.rpc("create_workspace", { for_user: ann.id, workspace_name: "Team", member_name: "Ann", invite_token: randomUUID() }));
  const { workspace_id } = check(await admin.from("workspace_members").select("workspace_id").eq("user_id", ann.id).single());
  check(await admin.from("workspace_members").insert({ user_id: ben.id, workspace_id, name: "Ben" }));
  check(await admin.from("reports").update({ workspace_id, maker_name: "Ann" }).eq("id", second.reportId));
  const retake = recording({ kind: "retake", reportId: second.reportId });
  assert.match((await ben.call("startUpload", retake, 4 * MB)).error, /^Whoever made this video has no room left/);
  assert.ok((await ben.call("startUpload", recording(), 4 * MB)).uploadUrl);
  console.log("OK a retake counts for whoever made the bug");

  // On the screen: the settings, and a save that does not fit.
  const page = await ann.context.newPage();
  await page.goto(`${BASE}/settings`);
  await page.getByText("12 of 8 MB used").waitFor();
  await page.getByText("12 of 8 MB used").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOTS}/storage-settings.png` });
  await clockScreen(ann.context);
  const recorder = await ann.context.newPage();
  const uploads = [];
  recorder.on("request", (request) => request.url().includes("/upload/sign/") && uploads.push(1));
  await begin(recorder);
  await sleep(1200);
  await button(recorder, "Mark step").click();
  await sleep(1200);
  await button(recorder, "Stop").click();
  await recorder.waitForURL("**/edit/**");
  await recorder.getByLabel("Name of the video").fill("One too many");
  await recorder.getByLabel("Name of step 1").fill("Pay");
  await button(recorder, "Save video").click();
  await recorder.getByRole("alert").filter({ hasText: "You have no room left" }).waitFor({ timeout: 40_000 });
  await recorder.screenshot({ path: `${SHOTS}/storage-full.png` });
  assert.equal(uploads.length, 0);
  assert.equal((await dbAll(recorder, "drafts")).length, 1);
  // After making room the same button saves it.
  check(await admin.storage.from("videos").remove(await filesOf(ann.id)));
  await button(recorder, "Try again").click();
  await recorder.waitForURL("**/report/**", { timeout: 40_000 });
  assert.equal((await dbAll(recorder, "drafts")).length, 0);
  console.log("OK the person hears it before the upload, keeps the recording, and can save it after making room");
});
