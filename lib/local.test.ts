import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { test } from "node:test";
import { chromium } from "playwright-core";

// Node has no IndexedDB, so this runs lib/local.ts in the installed Chrome.
test("drafts work next to old local reports, which are left alone", async () => {
  const source = await readFile(new URL("./local.ts", import.meta.url), "utf8");
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage();
    await page.route("http://localhost/**", (route) =>
      route.request().url().endsWith("/local.js")
        ? route.fulfill({ contentType: "text/javascript", body: stripTypeScriptTypes(source) })
        : route.fulfill({ contentType: "text/html", body: "<!doctype html>" }),
    );
    await page.goto("http://localhost/");

    const result = await page.evaluate(async () => {
      const draft = (id: string, createdAt: number) => ({
        id,
        kind: "bug" as const,
        title: id,
        steps: [],
        duration: 1,
        createdAt,
      });
      // The database as version 2 left it.
      await new Promise<void>((done) => {
        const req = indexedDB.open("retake", 2);
        req.onupgradeneeded = () => {
          for (const name of ["reports", "recordings", "drafts"]) {
            req.result.createObjectStore(name, { keyPath: "id" });
          }
          req.result.createObjectStore("chunks");
          req.transaction!.objectStore("reports").put({ id: "saved before", title: "Old" });
          req.transaction!.objectStore("drafts").put(draft("old", 1));
          req.transaction!.objectStore("chunks").put(new Blob(["one"]), ["old", "screen", 0]);
        };
        req.onsuccess = () => {
          req.result.close();
          done();
        };
      });

      const url = "/local.js";
      const db: typeof import("./local") = await import(url);
      await db.saveChunk(draft("old", 1), "screen", 1, new Blob([" two"]));
      await db.saveChunk(draft("new", 2), "screen", 0, new Blob(["other"]));
      const oldReports = await new Promise((done) => {
        void db.openDb().then((open) => {
          const req = open.transaction("reports").objectStore("reports").getAllKeys();
          req.onsuccess = () => done(req.result);
        });
      });
      const drafts = (await db.listDrafts()).map((d) => d.id);
      const video = await (await db.getTrack("old", "screen"))?.text();
      await db.deleteDraft("old");
      return {
        oldReports,
        drafts,
        video,
        gone: [await db.getDraft("old"), await db.getTrack("old", "screen")],
        kept: await (await db.getTrack("new", "screen"))?.text(),
      };
    });

    assert.deepEqual(result, {
      oldReports: ["saved before"],
      drafts: ["new", "old"],
      video: "one two",
      gone: [undefined, null],
      kept: "other",
    });
  } finally {
    await browser.close();
  }
});
