// A form that is sent before React has taken over the page, or with scripts blocked: what was typed
// never gets into an address, and the person sees a normal page.
import assert from "node:assert/strict";
import { BASE, button, cleanUp, launch, makeUser, signIn } from "./cloud.mjs";

const { browser, open } = await launch();
try {
  const ann = await makeUser();
  const context = await open();
  await context.route("**/*", (route) =>
    route.request().resourceType() === "script" ? route.abort() : route.continue());
  const page = await context.newPage();
  const seen = [];
  page.on("request", (request) => seen.push(request.url()));

  const press = async (path, fields, name, heading) => {
    await page.goto(BASE + path);
    for (const [label, value] of Object.entries(fields)) {
      await page.getByRole("textbox", { name: label }).or(page.getByLabel(label, { exact: true })).first().fill(value);
    }
    const [answer] = await Promise.all([
      page.waitForResponse((response) => response.request().isNavigationRequest()),
      button(page, name).click(),
    ]);
    assert.equal(answer.request().method(), "POST");
    assert.equal(answer.status(), 200, `${path} answers ${answer.status()}`);
    await page.getByRole("heading", { name: heading, exact: true }).waitFor();
    assert.equal(page.url(), BASE + path);
    for (const value of Object.values(fields)) {
      const [plain, coded] = [value, encodeURIComponent(value)];
      assert.ok(seen.every((url) => !url.includes(plain) && !url.includes(coded)), `${path} puts "${name}" in an address`);
    }
    console.log(`OK ${path}: "${name}" keeps what was typed out of every address`);
  };

  const account = { Email: "early@example.com", Password: "early-secret-1" };
  await press("/sign-in", account, "Sign in", "Sign in");
  await press("/sign-in?new=1", account, "Create account", "Create an account");
  await signIn(context, ann);
  await press("/settings", { "Your name": "Early Name" }, "Save name", "Settings");
  await press("/settings", { "Current password": "early-secret-2", "New password": "early-secret-3" }, "Change password", "Settings");
} finally {
  await browser.close();
  await cleanUp();
}
