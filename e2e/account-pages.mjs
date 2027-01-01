// The pages for signing in and signing up: what the form says before it asks the server, "Show", and the
// sun that comes up with it. Then the home page's picture that is moved with a mouse, the arrow keys and a finger. Makes no users.
import assert from "node:assert/strict";
import { BASE, button, launch, PHONE } from "./cloud.mjs";

const { browser, open } = await launch();
try {
  const cut = (page) => page.locator("[class*=_proof]").first().evaluate((box) => parseFloat(getComputedStyle(box).getPropertyValue("--proof-cut")));
  const near = async (page, percent) => assert.ok(Math.abs((await cut(page)) - percent) < 1, `the line is at ${await cut(page)}, not ${percent}`);
  const stands = { reducedMotion: "reduce" };

  const page = await (await open(stands)).newPage();
  await page.goto(`${BASE}/sign-in`, { waitUntil: "networkidle" });
  const email = page.getByRole("textbox", { name: "Email" });
  const password = page.getByRole("textbox", { name: "Password" });
  const says = async (name, words) => {
    await button(page, name).click();
    await page.getByRole("alert").filter({ hasText: words }).waitFor();
  };
  await email.fill("nobody");
  await says("Sign in", "That email address does not look right.");
  await email.fill("nobody@example.com");
  await says("Sign in", "Type your password.");
  assert.equal(await password.getAttribute("autocomplete"), "current-password");
  await button(page, "Create an account").click();
  assert.equal(await page.title(), "Create an account · Retake");
  assert.equal(await password.getAttribute("autocomplete"), "new-password");
  await password.fill("short");
  await says("Create account", "Choose a longer password.");
  assert.equal(await email.inputValue(), "nobody@example.com");
  assert.equal(await password.inputValue(), "short");
  await button(page, "Show password").click();
  assert.equal(await password.getAttribute("type"), "text");
  await button(page, "Hide password").click();
  assert.equal(await password.getAttribute("type"), "password");
  console.log("OK the form says what is wrong, keeps what was typed, and shows the password");

  // The sun comes up with each field, and the last one makes it day.
  const sun = async () => Number(await page.locator("[data-time=rise]").evaluate((sky) => getComputedStyle(sky).getPropertyValue("--up")));
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(await sun(), 0);
  await email.fill("nobody@example.com");
  assert.equal(await sun(), 0.5);
  await password.fill("long enough");
  assert.equal(await sun(), 1);
  console.log("OK the sun comes up while the form is filled in");

  // The picture on the home page.
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.locator("#again").scrollIntoViewIfNeeded();
  await near(page, 54);
  const slider = page.getByRole("slider", { name: "Compare before and after" });
  await slider.focus();
  await page.keyboard.press("ArrowRight");
  await near(page, 54.1);
  await page.keyboard.press("PageUp");
  await near(page, 64.1);
  await page.keyboard.press("End");
  await near(page, 100);
  const box = await slider.boundingBox();
  const at = (percent) => [box.x + (box.width * percent) / 100, box.y + box.height / 2];
  await page.mouse.move(...at(60));
  await near(page, 100);
  await page.mouse.down();
  await near(page, 60);
  await page.mouse.move(...at(35), { steps: 4 });
  await near(page, 35);
  await page.mouse.up();
  await page.mouse.move(...at(80));
  await near(page, 35);
  console.log("OK the picture moves with the keys and the mouse, and stands still with reduced motion");

  const phone = await (await open({ ...PHONE, viewport: { width: 390, height: 600 }, ...stands })).newPage();
  await phone.goto(BASE, { waitUntil: "networkidle" });
  await near(phone, 49);
  await phone.evaluate(() => document.querySelector("[class*=_proof]").scrollIntoView({ block: "center", behavior: "instant" }));
  const picture = await phone.getByRole("slider", { name: "Compare before and after" }).boundingBox();
  const [x, y] = [picture.x + picture.width / 2, picture.y + picture.height / 2];
  const cdp = await phone.context().newCDPSession(phone);
  const before = await phone.evaluate(() => scrollY);
  const swipe = async (right, down) => {
    const touch = (type, part) => cdp.send("Input.dispatchTouchEvent", {
      type, touchPoints: type === "touchEnd" ? [] : [{ x: x + right * part, y: y + down * part }],
    });
    await touch("touchStart", 0);
    for (let step = 1; step <= 10; step++) {
      await touch("touchMove", step / 10);
      await phone.waitForTimeout(16);
    }
    await touch("touchEnd");
    await phone.waitForTimeout(300);
  };
  await swipe(0, 120);
  assert.ok((await phone.evaluate(() => scrollY)) < before - 60, "the picture stops the page from scrolling");
  await phone.evaluate(() => document.querySelector("[class*=_proof]").scrollIntoView({ block: "center", behavior: "instant" }));
  await swipe(-100, 0);
  assert.ok((await cut(phone)) < 35, "a finger does not move the line");
  console.log("OK a finger moves the line sideways and scrolls the page up and down");

  const moving = await (await open()).newPage();
  await moving.goto(BASE);
  await moving.waitForTimeout(1500);
  await near(moving, 96); // it waits until it is seen
  await moving.evaluate(() => document.querySelector("[class*=_proof]").scrollIntoView({ block: "center", behavior: "instant" }));
  await moving.waitForTimeout(3000);
  await near(moving, 20);
  await moving.waitForTimeout(2200);
  await near(moving, 54);
  console.log("OK the line crosses once by itself, when it is seen");
} finally {
  await browser.close();
}
