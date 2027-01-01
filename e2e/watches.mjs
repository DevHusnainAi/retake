// "3 people watched": once for each browser that really plays the video, never the owner, a preview or an AI agent,
// and only the owner can see it. With `without` as an argument it checks a database that has no such table yet.
// Start the app first, then: node --env-file=.env.local e2e/watches.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { addRecording, addReport, admin, BASE, button, check, cleanUp, launch, makeUser, PHONE, signIn, stranger } from "./cloud.mjs";
import { pictures, sleep } from "./helpers.mjs";
import { makeKey, message, post } from "./mcp-client.mjs";

const { browser, open } = await launch();
const isAction = (request) => request.method() === "POST" && !!request.headers()["next-action"];
/** Plays it until it moves. Resolves to what the page sent, or null. */
const play = async (page, path) => {
  const sent = [];
  const answers = [];
  page.on("request", (request) => isAction(request) && sent.push(request));
  page.on("response", (response) => isAction(response.request()) && answers.push(response));
  await page.goto(`${BASE}${path}`);
  await button(page, "Play").first().click();
  await page.waitForFunction(() => [...document.querySelectorAll("video")].some((v) => !v.paused && v.currentTime > 0.5), null, { timeout: 20_000 });
  for (let i = 0; i < 20 && answers.length < Math.max(1, sent.length); i++) await sleep(50);
  for (const answer of answers) assert.equal(answer.status(), 200);
  return sent[0] ?? null;
};
const words = (page) => page.getByText(/(person|people|\d\+?) watched/); // also "4 watched" on a small card

try {
  const [ann, bob] = [await makeUser(), await makeUser()]; // the owner of the workspace goes last in cleanUp()
  // One after the other: "Watch me" is the newest, which the library shows large.
  const other = await addReport(ann, "The other one", 6, [1, 3]);
  const report = await addReport(ann, "Watch me", 6, [1, 3]);
  const path = `/r/${report.token}`;
  const as = async (user, options) => {
    const context = await open(options);
    if (user) await signIn(context, user);
    return { context, page: await context.newPage() };
  };
  const owner = await as(ann, { viewport: { width: 1440, height: 900 } });
  const shows = async (address, text) => {
    await owner.page.goto(`${BASE}${address}`);
    await owner.page.getByRole("heading", { name: "Watch me" }).waitFor();
    // In the library it stands in one line after other words.
    if (text) await owner.page.getByText(new RegExp(`(^|· )${text.replace("+", "\\+")}$`)).waitFor();
    else assert.equal(await words(owner.page).count(), 0, `${address} shows a count`);
  };
  const visitor = await as(null);

  if (process.argv[2] === "without") {
    assert.ok((await admin.from("watches").select()).error, "the table is there");
    await play(visitor.page, path);
    await shows(path);
    await shows("/");
    console.log("OK without the table everything works, and there is no count");
  } else {
    const rows = async ({ id } = report) => check(await admin.from("watches").select("watcher").eq("report_id", id)).map(({ watcher }) => watcher);
    const amount = async (wanted, why) => {
      for (let i = 0; i < 20 && (await rows()).length !== wanted; i++) await sleep(100);
      assert.equal((await rows()).length, wanted, why);
    };

    // What reads it, and does not play it.
    await visitor.page.goto(`${BASE}${path}`);
    await visitor.page.getByRole("button", { name: "Play" }).first().waitFor();
    for (const agent of ["Slackbot-LinkExpanding 1.0", "ClaudeBot/1.0"]) {
      const html = await (await fetch(`${BASE}${path}`, { headers: { "user-agent": agent } })).text();
      const image = html.match(/property="og:image" content="([^"]+)"/)[1].replaceAll("&amp;", "&").replace(/^https?:\/\/[^/]+/, BASE);
      assert.equal((await fetch(image)).status, 200);
    }
    const key = await makeKey(ann);
    const tools = (await (await post(key, message("tools/list"))).json()).result.tools;
    for (const { name, inputSchema } of tools.filter(({ annotations }) => annotations?.readOnlyHint)) {
      const answer = await post(key, message("tools/call", { name, arguments: inputSchema.required?.length ? { [inputSchema.required[0]]: `${BASE}${path}` } : {} }));
      assert.ok(!/watched|watches/.test(await answer.text()), `${name} tells the count`);
    }
    await sleep(500);
    await amount(0, "opening, a preview or an agent counts");
    await shows(path);
    await shows("/");
    console.log("OK opening the page, a link preview and an AI agent do not count, and 0 is not shown");

    const request = await play(visitor.page, path);
    await amount(1, "a visitor does not count");
    await shows(path, "1 person watched");
    await play(visitor.page, path); // the same browser again
    await sleep(500);
    await amount(1, "the same browser counts twice");
    await play(visitor.page, `/r/${other.token}`);
    for (let i = 0; i < 20 && !(await rows(other)).length; i++) await sleep(100);
    assert.equal((await rows(other)).length, 1);
    assert.notEqual((await rows(other))[0], (await rows())[0], "one browser can be followed between two videos");
    await addRecording(ann, report.id, "retake", 6, [1, 3]); // before and after, in the other player
    await Promise.all([play((await as(null, PHONE)).page, path), play((await as(bob)).page, path)]);
    await amount(3, "two more people do not count");
    console.log("OK one for each browser that plays it, also with a retake, by touch and signed in");

    assert.equal(await play(owner.page, path), null, "the owner's page sends something");
    const body = request.postDataBuffer();
    const headers = Object.fromEntries(Object.entries(request.headers()).filter(([name]) =>
      ["next-action", "content-type", "accept", "next-router-state-tree"].includes(name)));
    const sends = (context, data) => context.request.post(request.url(), { headers: { ...headers, origin: BASE }, data });
    const [token, number] = JSON.parse(body.toString());
    const fresh = () => JSON.stringify([token, randomUUID()]);
    assert.equal((await sends(owner.context, fresh())).status(), 200);
    for (const watcher of ["x", "", null, 5, { a: 1 }, [number]]) await sends(visitor.context, JSON.stringify([token, watcher]));
    for (const wrong of ["a".repeat(32), null, { a: 1 }]) await sends(visitor.context, JSON.stringify([wrong, randomUUID()]));
    check(await admin.from("reports").update({ link_on: false }).eq("id", report.id));
    await sends(visitor.context, fresh());
    check(await admin.from("reports").update({ link_on: true }).eq("id", report.id));
    await amount(3, "the owner, nonsense or a link that is off counts");
    await sends(visitor.context, fresh());
    await amount(4, "the copied request does not work, so the lines above prove nothing");
    console.log("OK the owner, nonsense and a link that is off do not count, also with direct requests");

    // Who can see it.
    for (const [who, client] of [["bob", bob.client], ["nobody", stranger()]]) {
      assert.deepEqual((await client.from("watches").select()).data ?? [], [], `${who} reads the table`);
      assert.deepEqual((await client.rpc("watch_counts")).data ?? [], [], `${who} reads the counts`);
    }
    assert.equal(check(await ann.client.rpc("watch_counts")).find((row) => row.report_id === report.id).watched, 4);
    for (const client of [ann.client, bob.client, stranger()]) {
      assert.equal((await client.from("watches").insert({ report_id: report.id, watcher: randomUUID() })).error?.code, "42501");
      assert.equal((await client.from("watches").delete().eq("report_id", report.id)).error?.code, "42501");
    }
    await visitor.page.goto(`${BASE}${path}`);
    await visitor.page.getByRole("heading", { name: "Watch me" }).waitFor();
    assert.ok(!/watched"?:\d|people watched/.test(await visitor.page.content()), "a visitor sees the count");

    await shows(path, "4 people watched");
    await pictures(owner.page, "watched-page");
    await owner.page.setViewportSize({ width: 1440, height: 900 });
    await shows("/", "4 people watched");
    await pictures(owner.page, "watched-library");
    await shows("/?q=Watch", "4 watched"); // found by a search it is a small card

    // Someone in the same workspace sees the video and not the count.
    const workspace_id = check(await admin.rpc("create_workspace", { for_user: ann.id, workspace_name: "Team", member_name: "Ann", invite_token: randomUUID() }));
    check(await admin.from("workspace_members").insert({ workspace_id, user_id: bob.id, name: "Bob" }));
    check(await admin.from("reports").update({ workspace_id, maker_name: "Ann" }).eq("id", report.id));
    const member = await as(bob);
    await member.page.goto(`${BASE}${path}`);
    await member.page.getByText("Your videos").first().waitFor({ state: "attached" });
    await member.page.getByRole("heading", { name: "Watch me" }).waitFor();
    assert.equal(await words(member.page).count(), 0, "a teammate sees the count");
    assert.deepEqual(check(await bob.client.rpc("watch_counts")), []);
    assert.deepEqual(check(await bob.client.from("watches").select()), []);

    check(await admin.from("watches").insert(Array.from({ length: 1100 }, () => ({ report_id: report.id, watcher: randomUUID() }))));
    assert.equal((await admin.from("watches").select("*", { count: "exact", head: true }).eq("report_id", report.id)).count, 1000);
    await owner.page.setViewportSize({ width: 1440, height: 900 });
    await shows(path, "1000+ people watched");
    check(await admin.from("reports").delete().eq("id", report.id));
    assert.deepEqual(await rows(), []);
    console.log("OK only the owner sees it, it stops at 1000, and it goes with the video");
  }
} finally {
  await browser.close();
  await cleanUp();
}
