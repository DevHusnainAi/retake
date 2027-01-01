// A second user and a stranger cannot read or change the first user's reports.
import assert from "node:assert/strict";
import { addRecording, addReport, admin, BASE, button, check, cleanUp, filesOf, launch, makeUser, PHONE, SHOTS, signIn, stranger } from "./cloud.mjs";

const { browser, open } = await launch();
try {
  const [ann, bob] = [await makeUser(), await makeUser()];
  const report = await addReport(ann, "Ann's secret bug");
  const retake = await addRecording(ann, report.id, "retake", 8, [1, 2, 3]);
  const own = await addReport(bob, "Bob's own bug");
  const row = async () => check(await admin.from("reports").select().eq("id", report.id).single());
  const before = await row();

  // Straight to Supabase with the publishable key.
  for (const [who, client] of [["bob", bob.client], ["nobody", stranger()]]) {
    for (const table of ["reports", "recordings"]) {
      const { data } = await client.from(table).select();
      const seen = (data ?? []).map((r) => r.report_id ?? r.id);
      assert.deepEqual(seen, who === "bob" ? [own.id] : [], `${who} reads ${table}`);
    }
  }
  for (const [who, client] of [["bob", bob.client], ["nobody", stranger()], ["ann", ann.client]]) {
    const refused = async (what, query) =>
      assert.equal((await query).error?.code, "42501", `${who} can ${what}`);
    await refused("update", client.from("reports").update({ title: "x" }).eq("id", report.id));
    await refused("delete", client.from("reports").delete().eq("id", report.id));
    await refused("judge", client.from("recordings").update({ verdict: "fixed" }).eq("id", retake.id));
    await refused("insert", client.from("recordings").insert({
      id: crypto.randomUUID(), report_id: own.id, kind: "retake", steps: [], duration: 1, storage_path: report.bug.path,
    }));
    const videos = client.storage.from("videos");
    assert.ok((await videos.download(report.bug.path)).error, `${who} downloads`);
    assert.ok((await videos.createSignedUrl(report.bug.path, 60)).error, `${who} signs`);
    assert.ok((await videos.upload(`${bob.id}/x`, new Blob(["x"], { type: "video/mp4" }))).error, `${who} uploads`);
    assert.deepEqual((await videos.list(`${ann.id}/${report.id}`)).data ?? [], [], `${who} lists`);
    const open = await fetch(videos.getPublicUrl(report.bug.path).data.publicUrl);
    assert.ok(open.status >= 400, "a plain address works");
  }
  console.log("OK direct access is refused");

  // Through the pages.
  const annContext = await open({ permissions: ["clipboard-read", "clipboard-write"] });
  await signIn(annContext, ann);
  const annPage = await annContext.newPage();
  const bobContext = await open();
  await signIn(bobContext, bob);
  const bobPage = await bobContext.newPage();
  const seen = await bobPage.goto(`${BASE}/report/${report.id}`);
  await bobPage.getByText("This video is not here").waitFor();
  assert.ok(!(await seen.text()).includes("secret bug"));

  // Bob sends exactly what Ann's page sends. Every action must refuse him.
  const replay = async (act) => {
    const waiting = annPage.waitForRequest((r) => r.method() === "POST" && !!r.headers()["next-action"]);
    await annPage.route("**/r/**", (route) =>
      route.request().method() === "POST" ? route.abort() : route.fallback());
    await act();
    const request = await waiting;
    const headers = Object.fromEntries(Object.entries(request.headers()).filter(([k]) =>
      ["next-action", "content-type", "accept", "next-router-state-tree", "origin"].includes(k)));
    const answer = await bobContext.request.post(request.url(), { headers: { ...headers, origin: BASE }, data: request.postDataBuffer() });
    await annPage.unroute("**/r/**");
    assert.equal(answer.status(), 500, "the action did not refuse");
    assert.deepEqual(await row(), before);
  };
  await annPage.goto(`${BASE}/report/${report.id}`);
  await annPage.getByRole("heading", { name: "Ann's secret bug" }).waitFor();
  await button(annPage, "More").click();
  await replay(() => button(annPage, "Turn link off").click());
  await annPage.getByText("That did not work.").waitFor();
  await annPage.keyboard.press("Escape");
  await replay(() => button(annPage, "Yes, it’s done").click());
  await button(annPage, "More").focus();
  await annPage.keyboard.press("Enter");
  await button(annPage, "Delete video").click();
  await replay(() => annPage.getByRole("dialog").getByRole("button", { name: "Delete video" }).click());
  assert.equal((await filesOf(ann.id)).length, 2);
  assert.equal(check(await admin.from("recordings").select().eq("id", retake.id).single()).verdict, null);
  console.log("OK bob's copies of ann's requests are refused");

  // The link: off, unknown, on again.
  await annPage.reload();
  await button(annPage, "Copy link").click();
  await annPage.getByText("Link copied").waitFor();
  const link = await annPage.evaluate(() => navigator.clipboard.readText());
  assert.equal(link, `${BASE}/r/${report.token}`);
  const visitor = await (await open(PHONE)).newPage();
  assert.equal((await visitor.goto(link)).status(), 200);
  const html = await visitor.content();
  for (const hidden of [ann.id, report.id, retake.id]) {
    // The ids are part of the storage path inside the signed addresses, and nowhere else.
    assert.ok(!html.replaceAll(/https?:[^"\\]+/g, "").includes(hidden), "an id leaks");
  }
  await button(annPage, "More").click();
  await button(annPage, "Turn link off").click();
  // Not "Copy link is gone": that button says "Copied" for a while.
  await annPage.getByText("Turn link on").first().waitFor({ state: "attached" });
  await annPage.screenshot({ path: `${SHOTS}/link-off.png` });
  const off = await visitor.goto(link);
  const offText = await visitor.locator("body").innerText();
  await visitor.screenshot({ path: `${SHOTS}/no-link.png` });
  const unknown = await visitor.goto(`${BASE}/r/${"a".repeat(32)}`);
  assert.deepEqual([off.status(), unknown.status()], [404, 404]);
  assert.equal(await visitor.locator("body").innerText(), offText);
  await button(annPage, "Turn link on").click();
  await button(annPage, "Copy link").waitFor();
  assert.equal((await visitor.goto(link)).status(), 200);
  console.log("OK link off, unknown and on");

  // Delete, with its files.
  await button(annPage, "More").click();
  await button(annPage, "Delete video").click();
  await annPage.screenshot({ path: `${SHOTS}/delete.png` });
  await annPage.getByRole("dialog").getByRole("button", { name: "Delete video" }).click();
  await annPage.waitForURL(`${BASE}/`);
  assert.deepEqual(await filesOf(ann.id), []);
  assert.deepEqual(check(await admin.from("reports").select("id").eq("id", report.id)), []);
  assert.equal((await visitor.goto(link)).status(), 404);
  console.log("OK delete takes the files too");
} finally {
  await browser.close();
  await cleanUp();
}
