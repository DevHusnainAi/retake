// The name and photo beside a video: who may set them, and that a visitor never gets an email address.
// Needs `next dev`, see server.mjs: node --env-file=.env.local e2e/sender.mjs
import assert from "node:assert/strict";
import { addReport, admin, check, filesOf, makeAnonymous, makeUser } from "./cloud.mjs";
import { recording, withServer } from "./server.mjs";

const JPEG = [0xff, 0xd8, 0xff, 1, 2, 3];
const saved = { saved: true };
const named = { saved: true, noPhoto: false };

await withServer("sender", async (person) => {
  const maker = await person(await makeUser());
  const [outsider, guest, visitor] = await Promise.all([
    makeUser().then(person), makeAnonymous().then(person), person(null),
  ]);
  const report = await addReport(maker, "A video");
  /** Everything a visitor gets with this link. */
  const shared = async (token = report.token) => {
    const seen = JSON.stringify(await visitor.see({ link: token }));
    for (const hidden of ["@example.com", maker.email.split("@")[0]]) assert.ok(!seen.includes(hidden), "the link tells an email address");
    return JSON.parse(seen).sharedReport;
  };

  assert.equal((await shared()).sender, null, "someone without a name has one");
  await visitor.refused("saveSender", "Vic");
  for (const bad of [" ", "x".repeat(61)]) assert.ok((await maker.call("saveSender", bad)).error);
  assert.ok((await maker.call("saveSender", "Ann", [1, 2, 3, 4])).error, "a file that is no JPEG");
  assert.ok((await maker.call("saveSender", "Ann", [...JPEG, ...Array(100_000).fill(0)])).error, "a photo that is too big");
  assert.equal((await shared()).sender, null, "a refused name was saved");

  assert.deepEqual(await maker.call("saveSender", " Ann "), named);
  assert.deepEqual((await shared()).sender, { name: "Ann", photo: null });
  assert.deepEqual(await maker.call("saveSender", "Ann", JPEG), named);
  const { photo } = (await shared()).sender;
  assert.deepEqual([...new Uint8Array(await (await fetch(photo)).arrayBuffer())], JPEG);
  assert.ok((await filesOf(maker.id)).includes(`${maker.id}/photo.jpg`));
  // A new name keeps the photo, and nobody changes it for somebody else.
  assert.deepEqual(await outsider.call("saveSender", "Mallory", JPEG), named);
  assert.deepEqual(await maker.call("saveSender", "Anna"), named);
  const { sender } = await shared();
  assert.equal(sender.name, "Anna");
  assert.ok(sender.photo);
  console.log("OK a name and a photo, and never an email address");

  // The video is from the name that was typed, also in a workspace where the name was another one.
  const { workspaceId } = await maker.call("createWorkspace", "Team", "Annie");
  assert.deepEqual(await maker.call("saveSender", "Ann Lee"), named);
  const video = recording("bug", undefined, { workspaceId, steps: [] });
  assert.deepEqual(await maker.save(video), saved);
  const token = await maker.call("linkOf", video.reportId);
  assert.equal((await shared(token)).sender.name, "Ann Lee");
  assert.deepEqual((await maker.see()).workspace.members.map((member) => member.name), ["Ann Lee"]);
  console.log("OK the same name in a workspace");

  for (const who of [outsider, guest, visitor]) await who.refused("linkOf", video.reportId);
  await maker.refused("linkOf", "nothing");
  assert.equal(token, check(await admin.from("reports").select("share_token").eq("id", video.reportId).single()).share_token);
  console.log("OK only who may see a video gets its link");
});
