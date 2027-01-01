// A full five minutes of busy 1080p with a webcam must stay under 50 MB. Takes a few minutes.
// Usage: node e2e/size.mjs screen.webm sound.webm cam.webm
import assert from "node:assert/strict";
import { createReadStream } from "node:fs";
import { createServer } from "node:http";
import { BASE, button, launch } from "./helpers.mjs";
import { check, cleanUp, admin, savedBy } from "./cloud.mjs";

const files = process.argv.slice(2);
const server = createServer((req, res) => {
  res.setHeader("access-control-allow-origin", "*");
  createReadStream(files[Number(req.url.slice(1))]).pipe(res);
}).listen(3199);
const id = crypto.randomUUID();
const { browser, context, page } = await launch();
try {
  await page.goto(BASE);
  await page.getByRole("link", { name: "Record a video" }).first().waitFor();
  await page.evaluate(async (id) => {
    const blobs = [];
    for (const n of [0, 1, 2]) blobs.push(await (await fetch(`http://localhost:3199/${n}`)).blob());
    const db = await new Promise((ok) => (indexedDB.open("retake").onsuccess = (e) => ok(e.target.result)));
    const tx = db.transaction(["drafts", "chunks"], "readwrite");
    tx.objectStore("drafts").put({
      id, kind: "bug", title: "Long", duration: 300, camOffset: 0, createdAt: Date.now(),
      steps: [{ id: "a", label: "One", t: 290 }],
    });
    ["screen", "sound", "cam"].forEach((name, i) => tx.objectStore("chunks").put(blobs[i], [id, name, 0]));
    await new Promise((ok) => (tx.oncomplete = ok));
    db.close();
  }, id);
  let t = Date.now();
  await page.goto(`${BASE}/edit/${id}`);
  await button(page, "Get the link").waitFor({ timeout: 60000 });
  console.log("edit page ready after", (Date.now() - t) / 1000, "s");
  t = Date.now();
  await page.getByLabel("From").fill("Ann");
  await button(page, "Get the link").click();
  await page.waitForURL("**/r/**", { timeout: 900000 });
  const [rec] = await savedBy(context);
  const { size } = check(await admin.storage.from("videos").info(rec.storage_path));
  console.log("saved in", (Date.now() - t) / 1000, "s:", (size / 1e6).toFixed(1), "MB for", rec.duration, "s");
  assert(size < 50e6);
} finally {
  await browser.close();
  server.close();
  await cleanUp();
}
