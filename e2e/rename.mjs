// A new title for a shared video: in its place on the page, with the keys and by touch, for a guest too. Visitors,
// the library and the link preview get it, and nobody but its maker can do it.
// Start the app first, then: node --env-file=.env.local e2e/rename.mjs
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { addReport, admin, BASE, check, cleanUp, launch, makeAnonymous, makeUser, PHONE, signIn } from "./cloud.mjs";
import { pictures } from "./helpers.mjs";

const { browser, open } = await launch();
try {
  const [ann, bob, guest] = await Promise.all([makeUser(), makeUser(), makeAnonymous()]);
  const [report, guests] = await Promise.all([addReport(ann, "First title", 2, [0.2, 0.8]), addReport(guest, "A guest's video", 2, [0.2, 0.8])]);
  const titleOf = async ({ id }) => check(await admin.from("reports").select("title").eq("id", id).single()).title;
  const until = async (get, wanted) => {
    for (let i = 0; i < 50; i++) {
      if ((await get()) === wanted) return;
      await new Promise((done) => setTimeout(done, 100));
    }
    assert.equal(await get(), wanted);
  };
  const as = async (user, options) => {
    const context = await open(options);
    if (user) await signIn(context, user);
    return { context, page: await context.newPage() };
  };
  const heading = (page, name) => page.getByRole("heading", { level: 1, name, exact: true });
  const field = (page) => page.getByRole("textbox", { name: "Title" });
  const edit = async (page, name) => {
    await heading(page, name).getByRole("button").click();
    await field(page).waitFor();
  };

  const visitor = (await as(null)).page;
  await visitor.goto(`${BASE}/r/${report.token}`);
  const preview = () => fetch(`${BASE}/r/${report.token}`).then((page) => page.text()).then((html) => html.match(/property="og:image" content="([^"]+)"/)[1]);
  const before = await preview();
  const { page, context } = await as(ann, { viewport: { width: 1440, height: 900 } });
  await page.goto(`${BASE}/r/${report.token}`);

  // The line stands still when it becomes a field.
  const top = async (thing) => (await thing.boundingBox()).y;
  const stood = await top(heading(page, "First title").getByRole("button"));
  const player = await top(page.locator("video").first());
  await edit(page, "First title");
  assert.ok(Math.abs((await top(field(page))) - stood) < 1.5, "the title jumps");
  assert.ok(Math.abs((await top(page.locator("video").first())) - player) < 1.5, "the video jumps");
  await pictures(page, "rename-field");
  await page.setViewportSize({ width: 1440, height: 900 });
  await field(page).fill("Nobody wants this");
  await page.keyboard.press("Escape");
  await heading(page, "First title").waitFor();
  assert.equal(await page.evaluate(() => document.activeElement.title), "Rename", "the focus is lost");
  assert.equal(await titleOf(report), "First title");

  // Only with the keys.
  await page.keyboard.press("Enter");
  await field(page).fill("  The second\n title ");
  await page.keyboard.press("Enter");
  await heading(page, "The second title").waitFor();
  await until(() => titleOf(report), "The second title");
  await heading(visitor, "The second title").waitFor({ timeout: 15_000 });
  assert.notEqual(await preview(), before, "the preview has its old address");
  console.log("OK Escape keeps the old title, Enter saves, and a visitor sees it without a refresh");

  // Leaving the field saves too.
  await edit(page, "The second title");
  await field(page).fill("Third");
  await page.locator("main").click({ position: { x: 4, y: 300 } });
  await until(() => titleOf(report), "Third");
  await edit(page, "Third");
  await field(page).fill("   ");
  await page.keyboard.press("Enter");
  await page.getByText("A title cannot be empty, so the old one stays").waitFor();
  await heading(page, "Third").waitFor();
  const long = "Wide words ".repeat(20);
  await edit(page, "Third");
  await field(page).pressSequentially(long.slice(0, 130));
  assert.equal((await field(page).inputValue()).length, 120);
  await page.keyboard.press("Escape");

  // Without a connection what was typed stays.
  await context.setOffline(true);
  await edit(page, "Third");
  await field(page).fill("Fourth");
  await page.keyboard.press("Enter");
  await page.getByText("The new title was not saved. Try again.").waitFor();
  assert.equal(await field(page).inputValue(), "Fourth");
  await context.setOffline(false);
  const sent = page.waitForRequest((r) => r.method() === "POST" && !!r.headers()["next-action"]);
  await page.keyboard.press("Enter");
  const request = await sent;
  await until(() => titleOf(report), "Fourth");
  await page.goto(BASE);
  await page.getByRole("link", { name: "Fourth" }).first().waitFor();
  console.log("OK leaving the field saves, an empty title and a lost connection lose nothing, and the library has it");

  // The same request from others, and with titles that the field does not let through.
  const headers = Object.fromEntries(Object.entries(request.headers()).filter(([name]) =>
    ["next-action", "content-type", "accept", "next-router-state-tree"].includes(name)));
  const send = async (user, title) => {
    const { context } = await as(user);
    const answer = await context.request.post(request.url(), { headers: { ...headers, origin: BASE }, data: JSON.stringify([report.id, title]) });
    return { status: answer.status(), text: await answer.text() };
  };
  const team = async (owner, member) => {
    const invite_token = randomUUID().replaceAll("-", "");
    const workspace_id = check(await admin.rpc("create_workspace", { for_user: owner.id, workspace_name: "Team", member_name: "Ann", invite_token }));
    check(await admin.rpc("join_workspace", { for_user: member.id, member_name: "Bob", invite_token }));
    check(await admin.from("reports").update({ workspace_id, maker_name: "Ann" }).eq("id", report.id));
  };
  for (const user of [null, bob, guest]) assert.equal((await send(user, "Stolen")).status, 500);
  await team(ann, bob);
  assert.equal((await send(bob, "Stolen")).status, 500, "a member renames what they did not make");
  const { page: member } = await as(bob);
  for (const other of [visitor, member]) {
    await other.goto(`${BASE}/r/${report.token}`);
    await heading(other, "Fourth").waitFor();
    assert.equal(await heading(other, "Fourth").getByRole("button").count(), 0);
  }
  for (const title of ["", "x".repeat(121), null, { a: 1 }, 5]) assert.match((await send(ann, title)).text, /A title needs 1 to 120 characters/);
  assert.equal(await titleOf(report), "Fourth");
  console.log("OK only its maker can, also with a request of their own");

  const { page: phone } = await as(guest, { ...PHONE, viewport: { width: 390, height: 664 } });
  await phone.goto(`${BASE}/r/${guests.token}`);
  await heading(phone, "A guest's video").getByRole("button").tap();
  await field(phone).fill("W".repeat(120));
  await phone.keyboard.press("Enter");
  await until(() => titleOf(guests), "W".repeat(120));
  assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "scrolls sideways");
  await phone.reload();
  await heading(phone, "W".repeat(120)).getByRole("button").tap();
  await field(phone).fill("The guest's new title");
  await phone.keyboard.press("Enter");
  await until(() => titleOf(guests), "The guest's new title");
  await heading(phone, "The guest's new title").waitFor();
  await pictures(phone, "rename-guest");
  console.log("OK a guest does it on a phone, with the longest title");
} finally {
  await browser.close();
  await cleanUp();
}
