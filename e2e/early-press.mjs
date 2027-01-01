// A form that is sent before React has taken over the page, or with scripts blocked: what was typed
// never gets into an address, and the person sees a normal page.
import assert from "node:assert/strict";
import { admin, BASE, button, check, cleanUp, launch, makeUser, signIn } from "./cloud.mjs";

const { browser, open } = await launch();
try {
  const [ann, ben] = [await makeUser(), await makeUser()];
  const context = await open();
  await context.route("**/*", (route) =>
    route.request().resourceType() === "script" ? route.abort() : route.continue());
  const page = await context.newPage();
  const seen = [];
  page.on("request", (request) => seen.push(request.url()));

  const press = async (path, fields, name, heading) => {
    await page.goto(BASE + path);
    // In the settings the password is in a row that opens, also without scripts.
    if ("Current password" in fields) await page.getByRole("heading", { name: "Password", exact: true }).click();
    for (const [label, value] of Object.entries(fields)) {
      await page.getByLabel(label).and(page.locator("input")).fill(value);
    }
    const [answer] = await Promise.all([
      page.waitForResponse((response) => response.request().isNavigationRequest()),
      name === "Enter" ? page.keyboard.press("Enter") : button(page, name).click(),
    ]);
    assert.equal(answer.request().method(), "POST");
    assert.equal(answer.status(), 200, `${name} answers ${answer.status()}`);
    await page.getByRole("heading", { name: heading, exact: true }).waitFor();
    assert.ok(page.url() === BASE + path, `"${name}" leads to another address`); // not shown: it can hold a code
    for (const value of Object.values(fields)) {
      const [plain, coded] = [value, encodeURIComponent(value)];
      assert.ok(seen.every((url) => !url.includes(plain) && !url.includes(coded)), `"${name}" puts a field in an address`);
    }
    console.log(`OK ${path.split("#")[0]}: "${name}" keeps what was typed out of every address`);
  };

  const account = { Email: "early@example.com", Password: "early-secret-1" };
  await press("/sign-in", account, "Sign in", "Welcome back.");
  await press("/sign-up", account, "Create account", "Keep every video.");
  await press("/forgot-password", { Email: "early@example.com" }, "Send the link", "Forgot your password?");
  const { properties } = check(await admin.auth.admin.generateLink({ type: "recovery", email: ann.email }));
  const link = `/new-password#${properties.hashed_token}`;
  await press(link, { "New password": "early-secret-4" }, "Save and sign in", "A new password.");

  // Scripts that only come after the typing: it is still there, and the link works.
  const slow = await (await open()).newPage();
  let arrive;
  const wait = new Promise((done) => (arrive = done));
  await slow.route("**/*.js*", async (route) => {
    await wait;
    await route.continue();
  });
  await slow.goto(BASE + link, { waitUntil: "commit" });
  const field = slow.getByRole("textbox", { name: "New password" });
  await field.fill("typed-before-ready");
  arrive();
  await slow.waitForFunction(() => Object.keys(document.forms[0] ?? {}).some((key) => key.startsWith("__react")));
  assert.equal(await field.inputValue(), "typed-before-ready", "what was typed is gone");
  await slow.getByRole("button", { name: "Show password" }).click();
  assert.equal(await field.getAttribute("type"), "text");
  await button(slow, "Save and sign in").click();
  await slow.waitForURL(`${BASE}/`);
  console.log("OK a password typed before the scripts came is still there, and is saved");

  await signIn(context, ben);
  await press("/settings", { "Your name": "Early Name" }, "Enter", "Settings");
  await press("/settings", { "Current password": "early-secret-2", "New password": "early-secret-3" }, "Change password", "Settings");
} finally {
  await browser.close();
  await cleanUp();
}
