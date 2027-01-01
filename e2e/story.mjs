// Who may read, add and delete replies, and that every "I fixed it" is kept.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { addRecording, addReport, admin, BASE, check, makeAnonymous, makeUser, stranger } from "./cloud.mjs";
import { recording, withServer } from "./server.mjs";

await withServer("story", async (person) => {
  const maker = await person(await makeUser()); // first, so that cleanUp() takes them last
  const [member, outsider, visitor] = await Promise.all([
    makeUser().then(person), makeUser().then(person), person(null),
  ]);
  const { workspaceId } = await maker.call("createWorkspace", "Team", "Olive");
  const { inviteToken } = (await maker.see()).workspace;
  assert.deepEqual(await member.call("joinWorkspace", inviteToken, "Max"), { workspaceId });
  const [report, members, own] = await Promise.all([
    addReport(maker, "In the team"), addReport(member, "Max's, in the team"), addReport(outsider, "Somebody else's"),
  ]);
  for (const [{ id }, maker_name] of [[report, "Olive"], [members, "Max"]]) {
    check(await admin.from("reports").update({ workspace_id: workspaceId, maker_name }).eq("id", id));
  }
  const rows = async (table = "replies", id = report.id) =>
    check(await admin.from(table).select().eq("report_id", id).order("id"));
  const reply = (text, more = {}) => ({ name: "Sam", text, retake: null, step: 0, seconds: 0.5, ...more });
  const saved = { saved: true };
  const without = (key, list) => list.map((item) => Object.fromEntries(Object.entries(item).filter(([k]) => k !== key)));

  // "I fixed it", a result, and "I fixed it" again.
  await visitor.call("claimFix", report.token);
  await visitor.call("claimFix", report.token); // the first press keeps its time
  const retake = await addRecording(maker, report.id, "retake", 8, [1, 2, 3]);
  await maker.call("setVerdict", report.id, retake.id, "still_broken");
  await visitor.call("claimFix", report.token);
  const claims = (await rows("fix_claims")).map((claim) => claim.claimed_at);
  assert.equal(claims.length, 2);
  const { fix_claimed_at } = check(await admin.from("reports").select("fix_claimed_at").eq("id", report.id).single());
  assert.equal(claims[1], fix_claimed_at);
  console.log("OK every claim is kept, and the old column works as before");

  // With only the link the name is asked for each time.
  assert.match((await outsider.call("commentOnLink", report.token, reply("x", { name: "" }))).error, /Enter a name/);
  // Replies from the link, a member and the maker.
  assert.deepEqual(await outsider.call("commentOnLink", report.token, reply(" Which\nbrowser? ")), saved);
  assert.deepEqual(await member.call("replyToReport", report.id, reply("Chrome", { name: "Olive", retake: 1, step: 2, seconds: 1 })), saved);
  assert.deepEqual(await maker.call("replyToReport", report.id, reply("Safari too", { retake: 1, step: null, seconds: 99 })), saved);
  for (const bad of [null, reply(""), reply("x".repeat(301)), reply("x", { name: " " }), reply("x", { retake: 2 }), reply("x", { step: 9 })]) {
    assert.ok((await outsider.call("commentOnLink", report.token, bad)).error);
  }
  const { story, sharedStory } = await maker.see({ report: report.id, link: report.token });
  const ids = story.replies.map((r) => r.id);
  assert.deepEqual(without("createdAt", without("id", story.replies)), [
    { name: "Sam", text: "Which\nbrowser?", fromLink: true, agent: null, retake: null, step: 0, seconds: 0.5 },
    { name: "Max", text: "Chrome", fromLink: false, agent: null, retake: 1, step: 2, seconds: 1 },
    // Before the first step there are 1.5 s in the bug and 1 s in the retake.
    { name: "Olive", text: "Safari too", fromLink: false, agent: null, retake: 1, step: null, seconds: 1.5 },
  ]);
  assert.deepEqual(story.claims, claims.map((claim) => ({ at: new Date(claim).getTime(), agent: null })));
  assert.deepEqual(story.retakes.map((r) => r.verdict), ["still_broken"]);

  // Without the ids, everybody else sees the same.
  const withoutIds = { ...story, replies: without("id", story.replies) };
  assert.deepEqual(sharedStory, withoutIds);
  assert.deepEqual((await member.see({ report: report.id })).story, withoutIds);
  // The video is for sender.mjs: its signed address has the ids of its folder in it.
  const { sharedReport, ...seen } = await visitor.see({ report: report.id, link: report.token });
  assert.equal(sharedReport.title, "In the team");
  assert.equal(seen.story, null);
  assert.deepEqual(seen.sharedStory, withoutIds);
  for (const hidden of [...ids, report.id, retake.id, maker.id, member.id, outsider.id, "@example.com"]) {
    assert.ok(!JSON.stringify(seen).includes(hidden), "the link tells too much");
  }
  console.log("OK replies from the link, a member and the maker, and no ids on the link");

  // The browser that made a video without an account does everything with it. The session says so, and nothing that
  // is sent can: with the right id, every other browser gets a no.
  const [anonymous, otherGuest] = await Promise.all([makeAnonymous().then(person), makeAnonymous().then(person)]);
  const theirs = await addReport(anonymous, "Made without an account");
  const newer = await addRecording(anonymous, theirs.id, "retake", 8, [1, 2, 3]);
  assert.deepEqual(await anonymous.call("replyToReport", theirs.id, reply("Mine", { name: "Gus" })), saved);
  const [mine] = await rows("replies", theirs.id);
  assert.deepEqual([mine.name, mine.from_link], ["Gus", false]);
  for (const who of [visitor, otherGuest, outsider]) {
    const fake = reply("Hello", { owner: anonymous.id, user: anonymous.id, from_link: false });
    for (const { id } of [report, theirs]) await who.refused("replyToReport", id, fake);
    await who.refused("deleteReply", theirs.id, mine.id);
    await who.refused("setVerdict", theirs.id, newer.id, "fixed");
    await who.refused("setLink", theirs.id, false);
    await who.refused("linkOf", theirs.id);
    await who.refused("deleteReport", theirs.id);
    await who.refused("startUpload", recording("retake", theirs.id));
  }
  await anonymous.refused("replyToReport", report.id, reply("Hello"));
  assert.equal((await rows("recordings", theirs.id)).find((r) => r.id === newer.id).verdict, null);
  assert.equal(check(await admin.from("reports").select("link_on").eq("id", theirs.id).single()).link_on, true);
  assert.equal((await rows("replies", theirs.id)).length, 1);
  assert.equal((await rows()).length, 3);
  await anonymous.call("deleteReply", theirs.id, mine.id);
  await visitor.call("claimFix", theirs.token);

  // A comment on the video page needs only the link and a name.
  assert.deepEqual(await visitor.call("commentOnLink", theirs.token, reply("Nice", { name: "Vic", agent: "Claude", from_link: false })), saved);
  assert.deepEqual((await rows("replies", theirs.id)).map((r) => [r.name, r.from_link, r.agent]), [["Vic", true, null]]);
  for (const bad of [null, reply(""), reply("x".repeat(301)), reply("x", { name: " " }), reply("x", { seconds: -1 })]) {
    assert.ok((await visitor.call("commentOnLink", theirs.token, bad)).error);
  }
  await maker.refused("commentOnLink", "a".repeat(32), reply("Hello"));
  console.log("OK a guest owns only what their browser made, others comment with the link, and I fixed it still works");

  // Deleting is for the maker of this report only.
  for (const who of [member, outsider, visitor]) await who.refused("deleteReply", report.id, ids[0]);
  await outsider.call("deleteReply", own.id, ids[0]); // their own report, and a reply that is not in it
  await maker.refused("deleteReply", members.id, ids[0]);
  assert.equal((await rows()).length, 3);
  await maker.call("deleteReply", report.id, ids[1]);
  assert.deepEqual((await rows()).map((r) => r.id).sort(), [ids[0], ids[2]].sort());

  // Nobody writes around the server.
  for (const [name, client] of Object.entries({ maker: maker.client, member: member.client, visitor: stranger() })) {
    const no = async (query) => assert.equal((await query).error?.code, "42501", `${name} writes directly`);
    await no(client.from("replies").insert({ report_id: report.id, name: "x", text: "x", from_link: false, seconds: 0 }));
    await no(client.from("replies").update({ text: "x" }).eq("report_id", report.id));
    await no(client.from("replies").delete().eq("report_id", report.id));
    await no(client.from("fix_claims").insert({ report_id: report.id, claimed_at: new Date() }));
    await no(client.from("fix_claims").delete().eq("report_id", report.id));
  }

  /** What the data API gives someone, straight from Supabase. */
  const direct = async (client) => {
    const found = await Promise.all(["replies", "fix_claims"].map((table) => client.from(table).select()));
    return found.map(({ data }) => data?.length ?? 0);
  };
  const getsNothing = async (who) => {
    assert.deepEqual(await direct(who.client), [0, 0]);
    for (const { id } of [report, members]) {
      assert.equal((await who.see({ report: id })).story, null);
      await who.refused("replyToReport", id, reply("Hello"));
      await who.refused("deleteReply", id, ids[0]);
    }
  };
  assert.deepEqual(await direct(maker.client), [2, 2]);
  assert.deepEqual(await direct(member.client), [2, 2]);
  await getsNothing(outsider);
  await visitor.refused("replyToReport", report.id, reply("Hello"));
  await maker.see();
  await maker.call("removeMember", member.id); // also loses the report they made there
  await getsNothing(member);
  console.log("OK the outsider and the removed member get nothing");

  // Without a workspace, a signed-in person types a name once, and then it is in the account.
  assert.ok((await outsider.call("replyToReport", own.id, reply("Hello", { name: " " }))).error);
  assert.deepEqual(await outsider.call("replyToReport", own.id, reply("Hi")), saved);
  assert.deepEqual(await outsider.call("replyToReport", own.id, reply("Hello", { name: "", step: null, seconds: null })), saved);
  assert.deepEqual((await rows("replies", own.id)).map((r) => [r.name, r.text, r.from_link, r.seconds]).sort(), [["Sam", "Hello", false, null], ["Sam", "Hi", false, 0.5]]);

  // The link off, and on again.
  await maker.call("setLink", report.id, false);
  for (const link of [report.token, randomUUID(), null]) {
    await outsider.refused("commentOnLink", link, reply("Hello"));
  }
  assert.equal((await visitor.see({ link: report.token })).sharedStory, null);
  assert.equal((await maker.see({ report: report.id })).story.replies.length, 2);
  await maker.call("setLink", report.id, true);
  assert.equal((await rows()).length, 2);

  // The limit, with five people pressing at once.
  check(await admin.from("replies").insert(Array.from({ length: 196 }, () =>
    ({ report_id: report.id, name: "Sam", text: "x", from_link: true, seconds: 0 }))));
  const pressed = await Promise.all(Array.from({ length: 5 }, async () => {
    const page = await outsider.context.newPage();
    await page.goto(`${BASE}/e2e-story`);
    await page.waitForFunction(() => window.calls);
    return page.evaluate(([token, reply]) => window.calls.commentOnLink(token, reply), [report.token, reply("Me too")]);
  }));
  assert.equal(pressed.filter((r) => r.saved).length, 2);
  assert.match(pressed.find((r) => r.error).error, /is full/);
  assert.equal((await rows()).length, 200);
  await visitor.refused("commentOnLink", report.token, reply("Me too"));
  await maker.see();
  await maker.call("deleteReply", report.id, ids[0]);
  assert.deepEqual(await outsider.call("commentOnLink", report.token, reply("Room again")), saved);
  console.log("OK the link off, and the limit");

  await maker.call("deleteReport", report.id);
  assert.deepEqual([await rows(), await rows("fix_claims")], [[], []]);
  console.log("OK the story goes with its report");
});
