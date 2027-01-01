// Changing the name and the password, and signing out. The rules hold on the server too.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { admin, BASE, button, check, cleanUp, launch, makeUser, PHONE, SHOTS, signIn, stranger, userIn } from "./cloud.mjs";

const { browser, open } = await launch();
try {
  const ann = await makeUser();
  const workspaceId = check(await admin.rpc("create_workspace", {
    for_user: ann.id, workspace_name: "Team", member_name: "Ann", invite_token: randomUUID(),
  }));
  const context = await open({ viewport: { width: 1440, height: 900 } });
  await signIn(context, ann);
  const page = await context.newPage();
  const settings = async () => {
    await page.goto(`${BASE}/settings`);
    await page.getByRole("heading", { name: "Settings" }).waitFor();
  };
  const shot = (name) => page.screenshot({ path: `${SHOTS}/settings-${name}.png`, fullPage: true });
  const says = (text) => page.getByText(text).waitFor();
  /** Lets the form send what it would not, as somebody without our page could. */
  const withoutRules = async () => {
    // Not before React has taken over the page.
    await page.waitForFunction(() => Object.keys(document.forms[0]).some((key) => key.startsWith("__react")));
    await page.evaluate(() => [...document.forms].forEach((form) => (form.noValidate = true)));
  };

  await settings();
  assert.equal(await page.getByLabel("Your name").inputValue(), "Ann");
  assert.equal(await button(page, "Save").count(), 0, "Save without a change");
  await page.getByLabel("Your name").fill("  Ann  Lee ");
  await page.getByLabel("Your photo").setInputFiles("public/landing/train-after.webp");
  await page.locator("form img").waitFor();
  await button(page, "Save").click();
  await says("Saved");
  await button(page, "Save").waitFor({ state: "hidden" });
  const { user } = check(await admin.auth.admin.getUserById(ann.id));
  assert.equal(user.user_metadata.name, "Ann Lee");
  const photo = check(await admin.storage.from("videos").download(`${ann.id}/photo.jpg`));
  assert.ok(photo.size > 500 && photo.size < 100_000, "the photo is not a small one");
  const members = check(await admin.from("workspace_members").select("name").eq("workspace_id", workspaceId));
  assert.deepEqual(members, [{ name: "Ann Lee" }]);
  await settings();
  assert.equal(await page.getByLabel("Your name").inputValue(), "Ann Lee");
  assert.match(await page.locator("form img").getAttribute("src"), /photo\.jpg/);
  await page.getByLabel("Your photo").setInputFiles({ name: "x.png", mimeType: "image/png", buffer: Buffer.from("no") });
  await says("This photo did not open.");
  await withoutRules();
  await page.getByLabel("Your name").fill(" ");
  await button(page, "Save").click();
  await says("Enter a name of up to 60 characters.");
  await page.route("**/settings", (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));
  await page.getByLabel("Your name").fill("Ann");
  await button(page, "Save").click();
  await says("Check your connection and try again.");
  await page.unroute("**/settings");
  console.log("OK the name is saved in the account and in the workspace");

  const old = ann.password;
  const next = randomUUID();
  /** The form is behind one line. */
  const openPassword = () => page.getByRole("heading", { name: "Password" }).click();
  const change = async (current, password) => {
    await page.getByLabel("Current password").fill(current);
    await page.getByLabel("New password").fill(password);
    await button(page, "Change password").click();
  };
  const works = async (password) =>
    !(await stranger().auth.signInWithPassword({ email: ann.email, password })).error;

  await settings();
  assert.equal(await page.getByLabel("Current password").isVisible(), false);
  await openPassword();
  await withoutRules();
  for (const [current, password, answer] of [
    ["not the password", next, "Your current password is not right."],
    ["", next, "Enter your current password."],
    [old, "short", "at least 8 characters."],
    [old, "x".repeat(100), "That new password is too long."],
    [old, old, "The new password is the same as the current one."],
  ]) {
    await page.getByLabel("New password").evaluate((field) => field.removeAttribute("maxlength"));
    await change(current, password);
    await page.getByRole("alert").filter({ hasText: answer }).waitFor();
    if (current === "not the password") await shot("wrong-password");
  }
  assert.ok(await works(old), "a refused change changed the password");

  const elsewhere = stranger();
  check(await elsewhere.auth.signInWithPassword({ email: ann.email, password: old }));
  await button(page, "Show password").last().click();
  assert.equal(await page.getByLabel("New password").getAttribute("type"), "text");
  await change(old, next);
  await button(page, "Saving…").waitFor();
  await says("Password changed.");
  assert.equal(await page.getByLabel("New password").inputValue(), "");
  assert.equal(await page.getByLabel("Current password").inputValue(), "");
  await shot("password-changed");
  assert.ok((await elsewhere.auth.refreshSession()).error, "the other device is still signed in");
  assert.ok(await works(next));
  assert.ok(!(await works(old)));
  await settings();
  console.log("OK the password needs the current one, and other devices are signed out");

  const phone = await open({ ...PHONE, viewport: { width: 390, height: 664 } });
  await phone.addCookies(await context.cookies());
  const small = await phone.newPage();
  await small.goto(`${BASE}/settings`);
  await small.getByRole("heading", { name: "Settings" }).waitFor();
  assert.ok(await small.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "the page is too wide");
  await small.screenshot({ path: `${SHOTS}/settings-phone.png`, fullPage: true });

  await button(page, "Sign out").click();
  await page.waitForURL(`${BASE}/`);
  assert.equal(await userIn(context), null);
  await page.goto(`${BASE}/settings`);
  await page.waitForURL(`${BASE}/sign-up?next=/settings`);
  await page.getByRole("heading", { name: "Keep every video." }).waitFor();
  // The phone's page is still open, without a session behind it.
  await phone.clearCookies();
  await small.getByLabel("Your name").fill("Somebody");
  await button(small, "Save").click();
  await small.getByText("You are signed out.").waitFor();
  console.log("OK signed out, and the settings are only for people with an account");
} finally {
  await browser.close();
  await cleanUp();
}
