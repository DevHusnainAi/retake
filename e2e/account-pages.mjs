// The pages for signing in and signing up: what the form says, where the cursor and the email go, the sun that
// comes up, and the keyboard of a phone. Then the home page's picture that is moved with a mouse, the arrow keys and a finger. Makes no users.
import assert from "node:assert/strict";
import { BASE, button, launch, PHONE } from "./cloud.mjs";

const { browser, open } = await launch();
try {
  const cut = (page) => page.locator("[class*=_proof]").first().evaluate((box) => parseFloat(getComputedStyle(box).getPropertyValue("--proof-cut")));
  const near = async (page, percent) => assert.ok(Math.abs((await cut(page)) - percent) < 1, `the line is at ${await cut(page)}, not ${percent}`);
  const stands = { reducedMotion: "reduce" };

  const page = await (await open(stands)).newPage();
  const at = (path) => page.goto(BASE + path, { waitUntil: "networkidle" });
  const email = page.getByRole("textbox", { name: "Email" });
  const password = page.getByRole("textbox", { name: "Password" });
  const focused = (field) => field.and(page.locator(":focus")).waitFor();
  /** Says it, marks these fields, ties the words to them. The words open below the fields, which stay where they are
   * against each other, and push the button down. With reduced motion at once. */
  const says = async (name, words, fields) => {
    const room = async () => {
      // What is above the words: the last field, with its hint if it has one.
      const field = page.locator("form:has(button) > div:has(input)").last();
      const [last, below] = [await field.boundingBox(), await button(page, name).boundingBox()];
      return [below.y - last.y - last.height, last.y - (await email.boundingBox()).y];
    };
    // Typing takes the last words away.
    await email.press("End");
    await email.press("Space");
    await email.press("Backspace");
    const [gap, apart] = await room();
    assert.ok(gap <= 19, `${Math.round(gap)} px are kept free above the button`);
    await button(page, name).click();
    const says = page.getByRole("alert").filter({ hasText: words });
    await says.waitFor();
    const [open, still] = await room();
    const high = (await says.boundingBox()).height;
    assert.ok(Math.abs(open - gap - high - 18) <= 1, `"${words}": ${open} px above the button, ${gap} before`);
    assert.equal(Math.round(still), Math.round(apart), `"${words}" moves the fields apart`);
    assert.equal(await says.evaluate((el) => el.getAnimations().length), 0, "it moves with reduced motion");
    for (const field of [email, password]) {
      const isWrong = fields.includes(field);
      assert.equal(await field.getAttribute("aria-invalid"), isWrong ? "true" : null, words);
      if (isWrong) assert.equal(await field.getAttribute("aria-describedby"), await says.getAttribute("id"));
    }
    await focused(fields.at(-1));
  };

  await at("/sign-in");
  await focused(email);
  assert.equal(await email.getAttribute("autocomplete"), "username");
  assert.equal(await password.getAttribute("autocomplete"), "current-password");
  await email.fill("nobody");
  await says("Sign in", "That email address does not look right.", [email]);
  await email.fill("nobody@example.com");
  assert.equal(await page.getByRole("alert").filter({ hasText: "look right" }).count(), 0, "it is still wrong while it is changed");
  await says("Sign in", "Type your password.", [password]);
  await password.fill("not the password");
  await says("Sign in", "That email and password do not match. Try again.", [email, password]);
  assert.equal(await email.inputValue(), "nobody@example.com");
  console.log("OK the cursor starts in the email, what is wrong is marked and read out, and no room is kept free for it");

  // Without reduced motion it opens softly. The empty place for the words is there before, for a screen reader.
  const soft = await (await open()).newPage();
  await soft.goto(`${BASE}/sign-in`, { waitUntil: "networkidle" });
  // The one for the whole form, above the button. Each field has its own too.
  const alert = soft.locator("form [role=alert]").last();
  assert.equal(await alert.innerText(), "");
  await soft.getByRole("textbox", { name: "Email" }).fill("nobody");
  await button(soft, "Sign in").click();
  await alert.filter({ hasText: "look right" }).waitFor();
  assert.ok(await alert.evaluate((el) => el.getAnimations().length > 0), "it does not open softly");

  // While it works: once, and it says so.
  let asked = 0;
  let answer;
  const wait = new Promise((done) => (answer = done));
  await page.route("**/auth/v1/token**", async (route) => { asked++; await wait; await route.abort(); });
  await button(page, "Sign in").click();
  await button(page, "Signing in…").waitFor();
  assert.ok(await button(page, "Signing in…").isDisabled());
  await password.press("Enter");
  answer();
  await page.getByRole("alert").filter({ hasText: "Check your connection and try again." }).waitFor();
  assert.equal(asked, 1, "it was sent twice");
  await page.unroute("**/auth/v1/token**");
  console.log("OK the button works once");

  // Two addresses, and the email goes along without being in them.
  await page.getByRole("link", { name: "Create an account" }).click();
  await page.waitForURL(`${BASE}/sign-up`);
  await page.getByRole("heading", { name: "Keep every video." }).waitFor();
  assert.equal(await page.title(), "Create an account · Retake");
  assert.equal(await email.inputValue(), "nobody@example.com");
  await focused(password);
  assert.equal(await password.getAttribute("autocomplete"), "new-password");
  const hint = page.locator("[id$=-hint]");
  assert.equal(await hint.innerText(), "At least 8 characters");
  await password.fill("short");
  assert.equal(await hint.innerText(), "5 of 8 characters");
  await says("Create account", "Choose a longer password.", [password]);
  await password.fill("long enough");
  assert.equal(await hint.innerText(), "11 characters");
  await button(page, "Show password").click();
  assert.equal(await password.getAttribute("type"), "text");
  await button(page, "Hide password").click();
  assert.equal(await password.getAttribute("type"), "password");
  await page.goBack();
  await page.waitForURL(`${BASE}/sign-in`);
  await page.getByRole("heading", { name: "Welcome back." }).waitFor();
  assert.equal(await email.inputValue(), "nobody@example.com");
  await at("/sign-in?new=1&next=/settings");
  assert.equal(decodeURIComponent(page.url()), `${BASE}/sign-up?next=/settings`);
  await page.getByRole("link", { name: "Sign in" }).click();
  await page.waitForURL(`${BASE}/sign-in?next=/settings`);
  console.log("OK sign up has its own address, Back works, the old one leads there, and the email goes along");

  // The sun comes up with each field, and the last one makes it day.
  const sky = (name) => page.locator("[data-rises]").evaluate((page, name) => Number(getComputedStyle(page).getPropertyValue(name)), name);
  await at("/sign-in");
  assert.deepEqual([await sky("--up"), await sky("--day")], [0, 0]);
  await email.fill("nobody@example.com");
  assert.equal(await sky("--up"), 0.5);
  await password.fill("long enough");
  assert.deepEqual([await sky("--up"), await sky("--day")], [1, 1]);
  await at("/forgot-password");
  assert.equal(await sky("--night"), 1);
  await email.fill("nobody@example.com");
  assert.equal(await sky("--up"), 1);
  console.log("OK the sun comes up while the form is filled in, and the moon at night");

  // Alone in the sky all the way up, at every size.
  await Promise.all([390, 768, 1024, 1440, 1870].map(async (width) => {
    const context = await open({ ...(width === 390 && PHONE), viewport: { width, height: width === 390 ? 844 : 900 } });
    const page = await context.newPage();
    for (const path of ["/sign-in", "/sign-up", "/forgot-password", "/new-password#x"]) {
      await page.goto(BASE + path, { waitUntil: "networkidle" });
      const near = () => page.evaluate(() => {
        const sun = document.querySelector("[data-rises] [class*=sun]").getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(document.querySelector("h1"));
        const middle = [sun.x + sun.width / 2, sun.y + sun.height / 2];
        const away = (box) => Math.hypot(...middle.map((at, i) => at - Math.min(Math.max(at, [box.left, box.top][i]), [box.right, box.bottom][i]))) - sun.width / 2;
        const all = [...range.getClientRects(), ...[...document.querySelectorAll("header a, form button[type=submit]")].map((el) => el.getBoundingClientRect())];
        return Math.round(Math.min(...all.map(away)));
      });
      // The samples rest beside the form, never behind the line.
      const over = await page.evaluate(() => {
        const line = document.querySelector("h1").getBoundingClientRect();
        return [...document.querySelectorAll("main figure")].filter((card) => card.checkVisibility() && card.getBoundingClientRect().top < line.bottom).length;
      });
      assert.equal(over, 0, `${path} at ${width}: a sample is behind the line`);
      const gaps = [await near()];
      for (const field of await page.locator("form input:visible").all()) {
        await field.fill("nobody@example.com");
        for (let i = 0; i < 8; i++) {
          gaps.push(await near());
          await page.waitForTimeout(180);
        }
      }
      assert.ok(Math.min(...gaps) >= 24, `${path} at ${width}: the sun is ${Math.min(...gaps)} px from something`);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path} at ${width} scrolls sideways`);
    }
    await context.close();
  }));
  console.log("OK the sun and the moon stay 24 pixels from the line, the logo and the buttons, also on their way");

  // The keyboard of a phone: it does not come by itself, and the form and its button stay above it.
  const hand = await (await open({ ...PHONE, viewport: { width: 390, height: 844 } })).newPage();
  for (const path of ["/sign-in", "/sign-up", "/forgot-password", "/new-password#x"]) {
    await hand.setViewportSize({ width: 390, height: 844 });
    await hand.goto(BASE + path, { waitUntil: "networkidle" });
    assert.ok(await hand.evaluate(() => document.activeElement === document.body), `${path}: the keyboard comes by itself`);
    const first = hand.locator("form input:visible").first();
    await first.tap();
    await hand.setViewportSize({ width: 390, height: 480 });
    await hand.waitForTimeout(400);
    for (const part of [first, hand.locator("form button[type=submit]")]) {
      const { y, height } = await part.boundingBox();
      assert.ok(y >= 0 && y + height <= 480, `${path}: ${Math.round(y)} to ${Math.round(y + height)} is not above the keyboard`);
      assert.ok(await part.evaluate((el) => { const box = el.getBoundingClientRect(); return el === document.elementFromPoint(box.x + 20, box.y + box.height / 2); }), `${path}: something covers the form`);
    }
  }
  console.log("OK on a phone the form and its button stay above the keyboard");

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
  const spot = (percent) => [box.x + (box.width * percent) / 100, box.y + box.height / 2];
  await page.mouse.move(...spot(60));
  await near(page, 100);
  await page.mouse.down();
  await near(page, 60);
  await page.mouse.move(...spot(35), { steps: 4 });
  await near(page, 35);
  await page.mouse.up();
  await page.mouse.move(...spot(80));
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
  await near(moving, 54); // it waits in the middle until it is seen
  await moving.evaluate(() => document.querySelector("[class*=_proof]").scrollIntoView({ block: "center", behavior: "instant" }));
  await moving.waitForTimeout(3000);
  await near(moving, 20);
  await moving.waitForTimeout(2200);
  await near(moving, 54);
  console.log("OK the line crosses once by itself, when it is seen");
} finally {
  await browser.close();
}
