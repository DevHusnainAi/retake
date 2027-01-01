// "Connect your AI" in Settings: a key is made, shown once, used and removed.
// Start the app first, then: node --env-file=.env.local e2e/mcp-keys.mjs
import assert from "node:assert/strict";
import { admin, BASE, button, check, cleanUp, launch, makeAnonymous, makeUser, PHONE, SHOTS, signIn } from "./cloud.mjs";
import { makeKey, ping, post } from "./mcp-client.mjs";

const { browser, open } = await launch();
try {
  const ann = await makeUser();
  const [bob, guest] = await Promise.all([makeUser(), makeAnonymous()]);
  await makeKey(bob, "Bob's agent");
  const context = await open({ permissions: ["clipboard-read", "clipboard-write"] });
  await signIn(context, ann);
  const page = await context.newPage();
  const go = async (tab = page) => {
    await tab.goto(`${BASE}/settings`);
    await tab.waitForLoadState("networkidle");
    await tab.getByRole("heading", { name: "Connect your AI" }).click();
    await button(tab, "Create key").waitFor();
  };
  const keys = async (user) => check(await admin.from("agent_keys").select("id, name, last_used_at").eq("owner", user.id).order("created_at"));
  const create = async (name) => {
    await page.getByLabel("Name of the key").fill(name);
    await page.keyboard.press("Enter");
  };

  await go();
  await create("  My\u202e laptop ");
  await button(page, "Copy command").click();
  await button(page, "Copied").waitFor();
  const command = await page.evaluate(() => navigator.clipboard.readText());
  const [, address, key] = command.match(/^claude mcp add --transport http retake (\S+) --header "Authorization: Bearer (rtk_[\w-]{43})"$/) ?? [];
  assert.ok(address === `${BASE}/mcp` && key, "the command is not right");
  await page.getByText("You will not see this key again.").waitFor();
  await button(page, "Copy key").click();
  assert.ok((await page.evaluate(() => navigator.clipboard.readText())) === key, "the key alone is not copied");
  const [mine] = (await keys(ann)).slice(-1);
  assert.deepEqual([mine.name, mine.last_used_at], ["My laptop", null]);
  assert.ok(!(await page.evaluate(() => JSON.stringify([location.href, document.cookie, { ...localStorage }, { ...sessionStorage }]))).includes("rtk_"));
  assert.equal((await post(key, ping)).status, 200);

  await go();
  assert.ok(!(await page.content()).includes("rtk_"), "the key is still there after a reload");
  const row = page.getByRole("list", { name: "Your keys" }).getByRole("listitem").filter({ hasText: "My laptop" });
  await row.getByText("Last used").waitFor();

  // Only with the keyboard, and only their own.
  const [bobs] = await keys(bob);
  await page.route("**/settings", (route) => {
    const body = route.request().postData();
    return body?.includes(mine.id) ? route.continue({ postData: body.replace(mine.id, bobs.id) }) : route.continue();
  });
  const remove = async () => {
    await row.getByRole("button", { name: "Remove My laptop" }).focus();
    await page.keyboard.press("Enter");
    const yes = button(page, "Remove key");
    await yes.focus();
    await page.keyboard.press("Enter");
    await yes.waitFor({ state: "hidden" });
  };
  await remove();
  assert.ok((await keys(bob)).some(({ id }) => id === bobs.id), "someone else's key was removed");
  await page.unroute("**/settings");
  assert.equal((await post(key, ping)).status, 200);
  await remove();
  await row.waitFor({ state: "detached" });
  assert.equal((await post(key, ping)).status, 401);
  console.log("OK a key is made, shown once, used, and removed only by its owner");

  await Promise.all(Array.from({ length: 10 }, (_, i) => makeKey(ann, `Agent ${i + 1}`)));
  await go();
  await create("Number 11");
  await page.getByText("You have 10 keys. Remove one first.").waitFor();
  assert.equal((await keys(ann)).length, 10);

  const phone = await open({ ...PHONE, viewport: { width: 390, height: 664 } });
  await signIn(phone, bob);
  const small = await phone.newPage();
  await go(small);
  await small.getByLabel("Name of the key").fill("W".repeat(40));
  await button(small, "Create key").click();
  await button(small, "Copy command").waitFor();
  assert.ok(await small.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "scrolls sideways");
  // A made-up key for the picture.
  await small.locator("code").evaluateAll((codes) => codes.forEach((code) => (code.textContent = code.textContent.replace(/rtk_[\w-]+/, `rtk_${"example".repeat(6)}x`))));
  await small.evaluate(() => document.querySelector("nextjs-portal")?.remove());
  await small.screenshot({ path: `${SHOTS}/mcp-settings-phone.png`, fullPage: true });

  // The page is still open, with a guest behind it.
  const before = (await keys(guest)).length;
  await phone.clearCookies();
  await signIn(phone, guest);
  await small.getByLabel("Name of the key").fill("Guest");
  await button(small, "Create key").click();
  await small.getByText("You are signed out.").waitFor();
  assert.equal((await keys(guest)).length, before);
  console.log("OK at most 10 keys, none for a guest, and it fits on a phone");
} finally {
  await browser.close();
  await cleanUp();
}
