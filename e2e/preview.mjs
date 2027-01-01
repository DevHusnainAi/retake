// What Slack gets for a share link: open, retake added, fixed, link off, and pictures that are missing or broken.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { STILL_TYPE, stillPath } from "../lib/still-rules.ts";
import { addRecording, addReport, admin, BASE, check, cleanUp, makeUser, SHOTS } from "./cloud.mjs";

const HEAD = Buffer.from("89504e470d0a1a0a", "hex");
const NAME = "The discount code turns the total into $NaN & “nothing” helps, whatever is in the cart or how often it is applied";

/** The picture at this address, saved as SHOTS/preview-<name>.png. */
async function picture(address, name) {
  const response = await fetch(address, { headers: { "user-agent": "Slack-ImgProxy (+https://api.slack.com/robots)" } });
  assert.equal(response.status, 200, name);
  assert.equal(response.headers.get("cache-control"), "private, no-store", name);
  const png = Buffer.from(await response.arrayBuffer());
  assert.deepEqual(png.subarray(0, 8), HEAD, `${name} is not a PNG`);
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630], name);
  writeFileSync(`${SHOTS}/preview-${name}.png`, png);
  return png;
}

/** The page's tags the way Slack reads them, without running any script. */
async function tags(token) {
  const response = await fetch(`${BASE}/r/${token}`, { headers: { "user-agent": "Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)" } });
  const html = await response.text();
  const read = (name) => html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`))?.[1].replaceAll("&amp;", "&");
  assert.equal(read("robots"), "noindex", "search engines may list it");
  return { status: response.status, html, title: read("og:title"), description: read("og:description"), image: read("og:image"), card: read("twitter:card") };
}

const here = (address) => address.replace(/^https?:\/\/[^/]+/, BASE);
const addStills = (token) => execFileSync(process.execPath, ["scripts/add-stills.mjs", token], { encoding: "utf8" });

try {
  const ann = await makeUser();
  const report = await addReport(ann, "Total is $NaN");
  const step = async (name, text) => {
    const seen = await tags(report.token);
    assert.equal(seen.status, 200);
    assert.match(seen.description, text);
    assert.equal(seen.card, "summary_large_image");
    return { ...seen, png: await picture(here(seen.image), name) };
  };
  const judge = async (id, verdict) => check(await admin.from("recordings").update({ verdict }).eq("id", id));

  const missing = await step("missing", /^Watch the video/);
  assert.equal(missing.title, "Total is $NaN");
  assert.match(addStills(report.token), /^1 added, 0 had one, 0 failed/);
  assert.match(addStills(report.token), /^0 added, 1 had one, 0 failed/);
  const opened = await step("open", /^Watch the video/);
  assert.notDeepEqual(opened.png, missing.png, "the picture is not shown");

  const retake = await addRecording(ann, report.id, "retake", 8, [1, 2, 3]);
  addStills(report.token);
  const again = await step("retake", /^Open\. Watch before and after/);
  assert.notEqual(again.image, opened.image, "Slack would show the old picture");
  await judge(retake.id, "still_broken");
  await step("still-broken", /^Still broken\./);
  await judge(retake.id, "fixed");
  const fixed = await step("fixed", /^Fixed\./);
  console.log("OK open, retake, still broken and fixed");

  check(await admin.storage.from("videos").upload(stillPath(retake.path), Buffer.from([0xff, 0xd8, 0xff, 1, 2, 3]), { contentType: STILL_TYPE, upsert: true }));
  await step("broken-picture", /^Fixed\./);
  check(await admin.from("reports").update({ title: NAME, fix_claimed_at: new Date() }).eq("id", report.id));
  await step("long-name", /^Fix is in\./);
  check(await admin.from("reports").update({ title: "W".repeat(120) }).eq("id", report.id));
  await step("long-word", /^Fix is in\./);
  console.log("OK a broken picture, and long names");

  check(await admin.from("reports").update({ link_on: false, title: "Secret" }).eq("id", report.id));
  const unknown = "a".repeat(32);
  const [off, none] = [await tags(report.token), await tags(unknown)];
  assert.deepEqual([off.status, none.status], [404, 404]);
  assert.ok(!/Secret|Fix is in|side by side\.<|\/preview/.test(off.html), "the page says something about the bug");
  assert.deepEqual([off.title, off.description, off.image], [none.title, none.description, none.image]);
  const neutral = await picture(`${BASE}/r/${unknown}/preview`, "off");
  for (const address of [here(fixed.image), `${BASE}/r/${report.token}/preview`, `${BASE}/r/x/preview`]) {
    assert.deepEqual(await picture(address, "off"), neutral, "the picture says something about the bug");
  }
  const home = await fetch(here(off.image));
  assert.deepEqual(Buffer.from(await home.arrayBuffer()), neutral);
  console.log("OK a link that is off looks like one that never was");
} finally {
  await cleanUp();
}
