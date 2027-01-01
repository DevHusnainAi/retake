// An owner, a member and an outsider. The outsider and a removed member get nothing.
import assert from "node:assert/strict";
import { addReport, admin, BASE, check, clip, filesOf, makeAnonymous, makeUser, stranger } from "./cloud.mjs";
import { recording, withServer } from "./server.mjs";

await withServer("workspaces", async (person) => {
  /** What the data API gives someone, straight from Supabase. */
  const direct = async (client) => {
    const rows = {};
    for (const table of ["workspaces", "workspace_members", "workspace_invites", "reports", "recordings"]) {
      rows[table] = (await client.from(table).select()).data?.length ?? 0;
    }
    return Object.values(rows);
  };
  const saved = async (id) => check(await admin.from("reports").select("*, recordings(*)").eq("id", id).maybeSingle());

  const owner = await person(await makeUser()); // first, so that cleanUp() takes it last
  const [member, outsider, anonymous, nobody] = await Promise.all([
    makeUser().then(person), makeUser().then(person), makeAnonymous().then(person), person(null),
  ]);

  // Everyone has something private first.
  const [privately, members] = await Promise.all([
    addReport(owner, "Olive's private bug"), addReport(member, "Max's private bug"),
  ]);

  // Create and join.
  for (const who of [anonymous, nobody]) await who.refused("createWorkspace", "Team", "Ann");
  assert.ok((await owner.call("createWorkspace", " ", "Olive")).error);
  assert.ok((await owner.call("createWorkspace", "Team", "x".repeat(61))).error);
  const { workspaceId } = await owner.call("createWorkspace", " Team ", "Olive");
  await owner.refused("createWorkspace", "Second", "Olive");
  const first = (await owner.see()).workspace.inviteToken;
  assert.match(first, /^[\w-]{32}$/);
  for (const who of [anonymous, nobody]) await who.refused("joinWorkspace", first, "Ann");
  assert.deepEqual((await nobody.see({ invite: first })).invite, { workspaceId, workspaceName: "Team", from: "Olive" });

  await owner.call("resetInvite");
  const invite = (await owner.see()).workspace.inviteToken;
  assert.notEqual(invite, first);
  await member.refused("joinWorkspace", first, "Max");
  assert.equal((await nobody.see({ invite: first })).invite, null);
  assert.deepEqual(await member.call("joinWorkspace", invite, "Max"), { workspaceId });
  await member.refused("joinWorkspace", invite, "Max");
  await member.refused("createWorkspace", "Mine", "Max");
  console.log("OK create, join, one workspace each, reset, no anonymous users");

  // Reports from both, saved into the workspace.
  const bugs = {};
  for (const who of [owner, member]) {
    const bug = recording("bug", undefined, { workspaceId });
    assert.deepEqual(await who.save(bug), { saved: true });
    assert.deepEqual(await who.save(bug), { saved: true }, "a second try");
    bugs[who.id] = bug.reportId;
  }
  const [olives, maxs] = [bugs[owner.id], bugs[member.id]];
  const mine = recording("bug");
  assert.deepEqual(await member.save(mine), { saved: true });
  assert.equal((await saved(mine.reportId)).workspace_id, null);

  const forMember = await member.see({ workspace: workspaceId, report: olives });
  assert.deepEqual(forMember.shared.map((r) => [r.id, r.madeBy]), [[maxs, "Max"], [olives, "Olive"]]);
  assert.deepEqual(forMember.mine.map((r) => r.id), [mine.reportId, members.id]);
  assert.deepEqual(forMember.workspace, {
    id: workspaceId, name: "Team", isOwner: false, inviteToken: null,
    members: [{ id: owner.id, name: "Olive", isOwner: true }, { id: member.id, name: "Max", isOwner: false }],
  });
  assert.ok(!JSON.stringify(forMember).includes("@example.com"), "an email address leaks");
  assert.equal(forMember.report.report.canManage, false);
  assert.equal(forMember.report.report.madeBy, "Olive");
  assert.equal((await fetch(forMember.report.bug.video)).status, 200);
  const forOwner = await owner.see({ workspace: workspaceId, report: olives });
  assert.deepEqual(forOwner.mine.map((r) => r.id), [privately.id]);
  assert.equal(forOwner.report.report.canManage, true);
  assert.equal((await owner.see({ report: members.id })).report, null, "Mine is open to the workspace");
  assert.equal((await member.see({ report: privately.id })).report, null);
  assert.deepEqual(await direct(owner.client), [1, 2, 1, 3, 3]);
  assert.deepEqual(await direct(member.client), [1, 2, 0, 4, 4]);
  console.log("OK the workspace and Mine show the right reports, with the maker's name");

  // A member replies to somebody else's report, and can do no more than that.
  const retake = recording("retake", olives);
  assert.deepEqual(await member.save(retake), { saved: true });
  await member.call("setVerdict", olives, retake.id, "still_broken");
  const replied = await saved(olives);
  assert.equal(replied.recordings.find((r) => r.id === retake.id).verdict, "still_broken");
  assert.equal(replied.link_on, true);
  await member.refused("deleteReport", olives);
  await member.refused("setLink", olives, false);
  await member.refused("startUpload", recording("bug", olives));
  await member.refused("resetInvite");
  await member.refused("removeMember", owner.id);
  await owner.refused("removeMember", owner.id);
  await owner.refused("deleteReport", maxs); // owning the workspace is not making the report
  await owner.refused("startUpload", recording("retake", members.id));
  assert.deepEqual(await saved(olives), replied);

  const refusesWrites = async (client, name) => {
    const no = async (what, query) => assert.equal((await query).error?.code, "42501", `${name} can ${what}`);
    await no("join", client.from("workspace_members").insert({ user_id: outsider.id, workspace_id: workspaceId, name: "x" }));
    await no("remove", client.from("workspace_members").delete().eq("user_id", owner.id));
    await no("rename", client.from("workspaces").update({ name: "x" }).eq("id", workspaceId));
    await no("reset", client.from("workspace_invites").update({ token: "x".repeat(32) }).eq("workspace_id", workspaceId));
    await no("move", client.from("reports").update({ workspace_id: workspaceId }).eq("id", members.id));
    await no("call join", client.rpc("join_workspace", { for_user: outsider.id, member_name: "x", invite_token: invite }));
    await no("call create", client.rpc("create_workspace", { for_user: outsider.id, workspace_name: "x", member_name: "x", invite_token: "y".repeat(32) }));
    const videos = client.storage.from("videos");
    const { storage_path } = replied.recordings[0];
    assert.ok((await videos.createSignedUrl(storage_path, 60)).error, `${name} signs`);
    assert.ok((await videos.createSignedUploadUrl(`${owner.id}/${olives}/x`)).error, `${name} signs an upload`);
    assert.ok((await videos.download(storage_path)).error, `${name} downloads`);
  };
  await Promise.all([
    refusesWrites(owner.client, "owner"), refusesWrites(member.client, "member"),
    refusesWrites(outsider.client, "outsider"), refusesWrites(anonymous.client, "anonymous"),
    refusesWrites(stranger(), "nobody"),
  ]);
  console.log("OK a member replies, and cannot manage");

  /** No way in for this person, through the app or around it. `own` is what they have in Mine. */
  const getsNothing = async (who, own) => {
    const before = await Promise.all([olives, maxs].map(saved));
    assert.deepEqual(await direct(who.client), [0, 0, 0, own, own]);
    for (const report of [olives, maxs]) {
      const seen = await who.see({ workspace: workspaceId, report });
      assert.deepEqual([seen.workspace, seen.shared, seen.report], [null, [], null]);
      assert.equal(seen.mine.length, own);
      await who.refused("startUpload", recording("retake", report));
      await who.refused("finishUpload", recording("retake", report));
      await who.refused("setVerdict", report, retake.id, "fixed");
      await who.refused("setLink", report, false);
      await who.refused("deleteReport", report);
    }
    await who.refused("startUpload", recording("bug", undefined, { workspaceId }));
    await who.refused("finishUpload", recording("bug", undefined, { workspaceId }));
    await who.refused("resetInvite");
    await who.refused("removeMember", member.id);
    assert.deepEqual(await Promise.all([olives, maxs].map(saved)), before);
  };
  await Promise.all([getsNothing(outsider, 0), getsNothing(anonymous, 0)]);
  console.log("OK the outsider gets nothing");

  // An address for an upload that was asked for in time does not help after the removal.
  const late = recording("retake", olives);
  const { uploadUrl } = await member.call("startUpload", late);
  await owner.call("removeMember", member.id);
  assert.equal((await fetch(uploadUrl, { method: "PUT", body: clip(8), headers: { "content-type": "video/mp4" } })).status, 200);
  await member.refused("finishUpload", late);
  await getsNothing(member, 2);
  await member.refused("joinWorkspace", invite, "Max"); // the old link is no way back
  const after = await owner.see({ workspace: workspaceId, report: maxs });
  assert.deepEqual(after.shared.map((r) => [r.id, r.madeBy]), [[maxs, "Max"], [olives, "Olive"]]);
  assert.deepEqual(after.workspace.members.map((m) => m.name), ["Olive"]);
  assert.equal((await fetch(after.report.bug.video)).status, 200);
  console.log("OK a removed member gets nothing, and their reports stay");

  // The share link still needs no account, and deleting takes everybody's videos.
  const link = `${BASE}/r/${replied.share_token}`;
  assert.equal((await nobody.page.goto(link)).status(), 200);
  await nobody.page.locator("video").first().waitFor();
  assert.equal((await filesOf(owner.id)).filter((f) => f.includes(olives)).length, 3); // bug, retake, late one
  await owner.see();
  await owner.call("deleteReport", olives);
  assert.equal(await saved(olives), null);
  const left = [...(await filesOf(owner.id)), ...(await filesOf(member.id))];
  assert.ok(!left.some((f) => f.includes(olives)), "videos are left over");
  assert.equal((await nobody.page.goto(link)).status(), 404);
  console.log("OK share link, and delete takes the member's videos too");
});
