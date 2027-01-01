// The frame of the signed-in pages: the sky of the right hour before anything is drawn, words on it that can be read
// at every hour, a sun that is never behind them, and the menus with the keys.
// Start the app first, then: node --env-file=.env.local e2e/shell.mjs
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { addReport, BASE, check, cleanUp, launch, makeUser, admin, PHONE, signIn } from "./cloud.mjs";

const { browser, open } = await launch();
const SKIES = { dawn: 7, noon: 14, dusk: 19, night: 22 };

/** Somewhere else in the world, on a slow computer. */
async function firstPaint(user, zone) {
  const context = await open({ timezoneId: zone });
  const errors = [];
  context.on("weberror", (e) => errors.push(e.error().message));
  context.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await signIn(context, user);
  const page = await context.newPage();
  await (await context.newCDPSession(page)).send("Emulation.setCPUThrottlingRate", { rate: 6 });
  // What <html> says each time something is added to the page, from the first element under the sky on.
  await page.addInitScript(() => {
    window.__skies = new Set();
    new MutationObserver(() => {
      if (document.querySelector("[class*=sky]")) window.__skies.add(document.documentElement.dataset.sky ?? "none");
    }).observe(document, { subtree: true, childList: true, attributes: true });
  });
  await page.goto(BASE, { waitUntil: "networkidle" });
  const hour = Number(new Intl.DateTimeFormat("en", { timeZone: zone, hour: "numeric", hourCycle: "h23" }).format());
  const sky = hour < 5 ? "night" : hour < 9 ? "dawn" : hour < 17 ? "noon" : hour < 20 ? "dusk" : null; // null: 20:30 is in this hour
  const seen = await page.evaluate(() => [...window.__skies]);
  assert.equal(seen.length, 1, `${zone}: the sky changed from ${seen}`);
  if (sky) assert.equal(seen[0], sky, zone);
  else assert.ok(["dusk", "night"].includes(seen[0]), zone);
  assert.deepEqual(errors, [], zone);
  await context.close();
}

/** A round sun: how far its edge is from the nearest point of a box. */
const gapTo = (sun, box) => Math.hypot(...[["x", "width"], ["y", "height"]].map(([at, size]) => {
  const middle = sun[at] + sun[size] / 2;
  return middle - Math.min(Math.max(middle, box[at]), box[at] + box[size]);
})) - sun.width / 2;

/** On the page of a video and in the recorder it stands alone too, and the player is as wide for everyone. */
async function alone(user, { id, token }, [width, height]) {
  const options = { ...(width < 500 && PHONE), viewport: { width, height } };
  const [own, other] = [await open(options), await open(options)];
  await signIn(own, user);
  const widths = [];
  for (const [context, path] of [[own, `/r/${token}`], [other, `/r/${token}`], [own, `/report/${id}/retake`], [own, "/record"], [other, "/no-such-page"], [own, "/workspace"]]) {
    const page = await context.newPage();
    await page.goto(BASE + path, { waitUntil: "networkidle" });
    const { sun, boxes, player, parts } = await page.evaluate(() => {
      const box = (element) => (({ x, y, width, height }) => ({ x, y, width, height }))(element.getBoundingClientRect());
      const range = document.createRange();
      range.selectNodeContents(document.querySelector("h1"));
      return {
        sun: box(document.querySelector("[data-rises] [class*=sun]") ?? document.querySelector("[class*=sun]")),
        boxes: [...document.querySelectorAll("header, main section, main form, main [class*=sheet]")].filter((e) => e.checkVisibility()).map(box).concat([...range.getClientRects()].map(({ x, y, width, height }) => ({ x, y, width, height }))),
        player: document.querySelector("main section")?.getBoundingClientRect().width,
        // The player, the row below it and the comments.
        parts: ["main section", "[aria-label='Next step']", "[aria-label=Comments]"].map((s) => document.querySelector(s)?.getBoundingClientRect().toJSON()),
      };
    });
    const gap = Math.min(...boxes.map((box) => gapTo(sun, box)));
    // A low window has no room for it beside a card, and there it is away.
    const away = sun.width === 0 && width >= 1024 && height < 850;
    assert.ok(away || (sun.width >= 40 && gap >= 24), `${path.slice(0, 8)} ${width}x${height}: the sun is ${Math.round(gap)} px from something`);
    if (path.startsWith("/r/")) widths.push(player);
    if (path.startsWith("/r/") && width >= 1024) {
      const [video, row, comments] = parts;
      assert.deepEqual([row.left, row.right, row.bottom], [video.left, video.right, comments.bottom], `${width}x${height}: the row below the video is not as wide as the player`);
    }
    await page.close();
  }
  assert.equal(widths[0], widths[1], `${width}x${height}: the player is not as wide for a visitor`);
  await Promise.all([own.close(), other.close()]);
}

/** Where the logo begins and the bar ends, on every page and while one is on its way. With the scroll bars that a
 * window really has: they are on a long page and not on a short one, and must not move anything. */
async function oneBar(user, video) {
  const real = await launch({ ignoreDefaultArgs: ["--hide-scrollbars"] });
  for (const [width, height] of [[1280, 720], [1440, 900], [1920, 1080], [390, 844]]) {
    const options = { ...(width < 500 && PHONE), viewport: { width, height } };
    const [own, other] = [await real.open(options), await real.open(options)];
    await signIn(own, user);
    const seen = [];
    let scrollBars = 0;
    const measure = async (page, what) => {
      await page.locator("header [class*=logo]").first().waitFor();
      // The page is centred as the bar is, and on the pages with a sky their left edges are one line.
      const off = await page.evaluate(() => {
        const box = (selector) => document.querySelector(selector)?.getBoundingClientRect();
        const [header, main] = [box("header"), box("main")];
        const centre = (b) => b.x + b.width / 2;
        const lefts = document.querySelector("[data-shell]") ? ["main h1", "main section"].map((s) => box(s)?.left ?? header.left) : [];
        return [main ? centre(main) - centre(header) : 0, ...lefts.map((left) => left - header.left)];
      });
      assert.ok(off.every((d) => Math.abs(d) <= 0.5), `${what} ${width}x${height}: bar, title and panel are not in one line: ${off}`);
      const [left, right, bar] = await page.evaluate(() => [
        document.querySelector("header [class*=logo]").getBoundingClientRect().left,
        document.querySelector("header").getBoundingClientRect().right,
        innerWidth - document.documentElement.clientWidth,
      ]);
      scrollBars += bar > 0;
      seen.push([what, Math.round(left * 2) / 2, Math.round(right * 2) / 2]);
    };
    for (const [context, who, paths] of [
      [own, "own", ["/", "/settings", "/workspace", "/record", `/r/${video.token}`, "/edit/none", "/no-such-page"]],
      [other, "visitor", [`/r/${video.token}`, "/sign-in", "/forgot-password", "/new-password"]],
    ]) {
      const page = await context.newPage();
      for (const path of paths) {
        await page.goto(BASE + path, { waitUntil: "networkidle" });
        await measure(page, `${who} ${path.slice(0, 5)}`);
      }
      await page.close();
    }
    // While a page is on its way: what the server says about it is held back.
    const page = await own.newPage();
    for (const [path, press, there] of [
      ["/settings", () => page.getByRole("button", { name: /Account$/ }).click().then(() => page.getByRole("link", { name: "Settings" }).click()), "[inert] main"],
      [`/report/${video.id}`, () => page.getByRole("link", { name: "One video" }).first().click(), "[aria-busy]"],
    ]) {
      await page.goto(BASE, { waitUntil: "networkidle" });
      let release;
      const gate = new Promise((ok) => (release = ok));
      await page.route(`**${path}?_rsc=*`, async (route) => {
        if (!route.request().headers()["next-router-prefetch"]) await gate;
        return route.continue();
      });
      await press();
      await page.locator(there).first().waitFor();
      await measure(page, `loading ${path.slice(0, 7)}`);
      release();
    }
    const [, left, right] = seen[0];
    console.log(`bar ${width}x${height}: logo from ${left}, ends at ${right}, on ${seen.length} pages, ${scrollBars} with a scroll bar`);
    assert.deepEqual(seen.filter(([, l, r]) => Math.abs(l - left) > 0.5 || Math.abs(r - right) > 0.5), [], `${width}x${height}: the logo or the end of the bar moves, from ${seen[0]}`);
    if (width > 500) assert.ok(scrollBars > 0 && scrollBars < seen.length, "not seen with and without a scroll bar");
    await Promise.all([own.close(), other.close()]);
  }
  await real.browser.close();
}

/** The lowest contrast of white with what is behind these words, and whether the sun or a panel is near them. */
async function readable(user, [width, height], sky) {
  const context = await open({ ...(width < 500 && PHONE), deviceScaleFactor: 1, viewport: { width, height } });
  await signIn(context, user);
  const page = await context.newPage();
  const day = new Date();
  day.setHours(SKIES[sky], 0, 0, 0);
  await page.clock.setFixedTime(day);
  await page.goto(BASE, { waitUntil: "networkidle" });
  const what = `${sky} ${width}x${height}`;
  const words = { line: "h1", bar: "header" };
  const boxes = await page.evaluate((words) => Object.fromEntries(Object.entries({ ...words, sun: "[class*=sun]", panel: "main section", record: "header a[href^='/record']" })
    .map(([name, selector]) => {
      const element = document.querySelector(selector);
      const range = document.createRange();
      range.selectNodeContents(element);
      // Of the words, not of the block that they are in.
      const { x, y, width, height } = (name === "line" ? range : element).getBoundingClientRect();
      return [name, { x, y, width, height }];
    })), words);
  // Where the letters of the big line are. Its block is wider.
  const letters = await page.evaluate(() => {
    const walker = document.createTreeWalker(document.querySelector("h1"), NodeFilter.SHOW_TEXT);
    const all = [];
    while (walker.nextNode()) {
      const range = document.createRange();
      range.selectNodeContents(walker.currentNode);
      all.push(...range.getClientRects());
    }
    return all.filter((rect) => rect.width > 0).map(({ x, y, width, height }) => ({ x, y, width, height }));
  });
  for (const [name, box] of Object.entries(boxes)) {
    if (name === "sun") continue;
    for (const line of name === "line" ? letters : [box]) {
      const { sun } = boxes;
      const gap = gapTo(sun, line);
      const needed = name === "line" ? 0 : 24; // it stands alone, not on a button or under the bar
      assert.ok(gap > needed, `${what}: the sun is ${Math.round(gap)} px from "${name}"`);
    }
  }
  // Only what is behind the words is left in the picture.
  await page.addStyleTag({ content: "h1, [role=status], header *, label *, input, input::placeholder { color: transparent !important; transition: none !important } header svg, header a *, header span, label svg { visibility: hidden !important }" });
  const picture = (await page.screenshot()).toString("base64");
  for (const [name, box] of Object.keys(words).flatMap((name) => (name === "line" ? letters : [boxes[name]]).map((box) => [name, box]))) {
    const contrast = await page.evaluate(async ({ picture, box }) => {
      const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${picture}`)).blob());
      const canvas = new OffscreenCanvas(image.width, image.height).getContext("2d");
      canvas.drawImage(image, 0, 0);
      // Inside of the edge, which a bar and a field have.
      const { data } = canvas.getImageData(Math.round(box.x) + 3, Math.round(box.y) + 3, Math.round(box.width) - 6, Math.round(box.height) - 6);
      const part = (value) => ((value /= 255) <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
      const light = [];
      for (let i = 0; i < data.length; i += 4) light.push(0.2126 * part(data[i]) + 0.7152 * part(data[i + 1]) + 0.0722 * part(data[i + 2]));
      light.sort((a, b) => a - b);
      // Without the few brightest pixels: stars.
      return 1.05 / (light[Math.floor(light.length * 0.995)] + 0.05);
    }, { picture, box });
    lowest.push([contrast, `${what} ${name}`]);
  }
  await context.close();
}
const lowest = [];

/** Every menu: in with the keys, through the rows, and the focus back on the button. And the question of one of them. */
async function menus(user, video) {
  const page = await (async () => {
    const context = await open();
    await signIn(context, user);
    return context.newPage();
  })();
  await page.goto(BASE, { waitUntil: "networkidle" });
  // Without the letter in the face of a workspace.
  const focused = () => page.evaluate(() => {
    const row = document.activeElement.cloneNode(true);
    row.querySelectorAll("[aria-hidden=true]").forEach((picture) => picture.remove());
    return row.textContent.trim();
  });
  const press = (key) => page.keyboard.press(key);
  const all = [
    ["account", /Account$/, ["Your videos", "Settings", "Sign out"]],
    ["space", /^Workspace/, ["My videos", "Mug shop", "Members and invite"]],
    ["more", "More", ["Copy for AI", "Turn link off", "Delete video"]],
    ["speed", /^Speed/, ["Normal", "1.25×", "1.5×", "2×"]],
  ];
  for (const [id, name, rows] of all) {
    if (id === "more") await page.goto(`${BASE}/r/${video.token}`, { waitUntil: "networkidle" });
    const button = page.getByRole("button", { name });
    const menu = button.locator("xpath=following-sibling::*[@popover]");
    await button.focus();
    await press("ArrowDown");
    await menu.waitFor();
    for (const row of [...rows, rows[0]]) {
      assert.equal(await focused(), row);
      await press("ArrowDown");
    }
    await press("End");
    assert.equal(await focused(), rows.at(-1));
    await press("Home");
    assert.equal(await focused(), rows[0]);
    await press("ArrowUp");
    assert.equal(await focused(), rows.at(-1));
    await press("Escape");
    await menu.waitFor({ state: "hidden" });
    assert.ok(await button.evaluate((el) => el === document.activeElement), `${id}: Escape loses the focus`);
    await button.click();
    await menu.waitFor();
    for (const box of await menu.locator("a, button").all()) assert.ok((await box.evaluate((row) => row.offsetHeight)) >= 44, `${id}: a low row`);
    await page.mouse.click(20, 450); // the sky, because a card would open
    await menu.waitFor({ state: "hidden" });
    // The browser tells that a menu closed a moment after it is gone: a focus that stays lost runs into the limit.
    await button.and(page.locator(":focus")).waitFor();
    await button.click();
    await press("End");
    await press("Tab");
    await menu.waitFor({ state: "hidden" });
    assert.ok(!(await button.evaluate((el) => el === document.activeElement)), `${id}: Tab does not go on`);
  }

  const more = page.getByRole("button", { name: "More" });
  const ask = page.getByRole("dialog", { name: "Delete this video?" });
  for (const leave of [() => press("Escape"), () => press("Enter"), () => page.mouse.click(20, 450)]) {
    await more.focus();
    await press("ArrowDown");
    await press("End");
    await press("Enter");
    await ask.waitFor();
    assert.equal(await focused(), "Keep it");
    for (const [key, name] of [["ArrowRight", "Delete video"], ["Home", "Keep it"], ["End", "Delete video"], ["ArrowLeft", "Keep it"], ["Tab", "Delete video"], ["Shift+Tab", "Keep it"]]) {
      await press(key);
      assert.equal(await focused(), name, `${key} in the dialog`);
    }
    await leave();
    await ask.waitFor({ state: "hidden" });
    await more.and(page.locator(":focus")).waitFor();
  }
}

/** Once the page has moved under the bar, nothing shows through it. */
async function solid(user) {
  const context = await open({ viewport: { width: 1440, height: 900 } });
  await signIn(context, user);
  const page = await context.newPage();
  await page.goto(`${BASE}/settings`, { waitUntil: "networkidle" });
  await page.mouse.move(720, 450);
  await page.mouse.wheel(0, 80);
  await page.waitForFunction(() => {
    const { opacity, backgroundColor } = getComputedStyle(document.querySelector("header"), "::before");
    return opacity === "1" && backgroundColor === "rgb(13, 19, 48)";
  });
  await context.close();
}

try {
  const user = await makeUser();
  check(await admin.auth.admin.updateUserById(user.id, { user_metadata: { name: "Bartholomew Ashworth" } }));
  const video = await addReport(user, "One video", 2, [0.2]);
  check(await admin.rpc("create_workspace", { for_user: user.id, workspace_name: "Mug shop", member_name: "Bartholomew Ashworth", invite_token: randomBytes(24).toString("base64url") }));
  for (const zone of ["Asia/Tokyo", "America/Los_Angeles", "Europe/Lisbon"]) await firstPaint(user, zone);
  console.log("OK the sky of the right hour is there from the first paint, on a slow computer, without errors");
  await oneBar(user, video);
  console.log("OK the logo and the end of the bar are at the same place on every page");
  await solid(user);
  console.log("OK nothing shows through the bar after scrolling");
  await menus(user, video);
  console.log("OK the menus and a question with the keys, and the focus goes back");
  await Promise.all([[1440, 900], [1870, 1368], [1024, 768], [390, 844]].map((size) => alone(user, video, size)));
  console.log("OK the sun stands alone on the page of a video and in the recorder, and the player is as wide for everyone");
  for (const size of [[1440, 900], [1870, 1368], [1024, 600], [700, 500], [390, 844], [320, 568]])
    await Promise.all(Object.keys(SKIES).map((sky) => readable(user, size, sky)));
  lowest.sort(([a], [b]) => a - b);
  console.log("lowest:", lowest.slice(0, 4).map(([contrast, where]) => `${contrast.toFixed(2)} ${where}`).join(", "));
  assert.ok(lowest[0][0] >= 4.5, `too little contrast: ${lowest[0]}`);
  console.log("OK words on the sky have a contrast of 4.5 at every hour and size, and the sun is clear of them");
} finally {
  await browser.close();
  await cleanUp();
}
