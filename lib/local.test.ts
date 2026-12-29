import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { stripTypeScriptTypes } from "node:module";
import { test } from "node:test";
import { chromium } from "playwright-core";

// Node has no IndexedDB, so this runs lib/local.ts in the installed Chrome.
test("reports and recordings survive a round trip", async () => {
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
      const url = "/local.js";
      const db: typeof import("./local") = await import(url);
      const recording = (id: string, reportId: string, createdAt: number) => ({
        id,
        reportId,
        createdAt,
        kind: "bug" as const,
        steps: [],
        duration: 1,
        blob: new Blob([id]),
      });

      await db.saveReport({ id: "a", title: "Old", createdAt: 1 });
      await db.saveReport({ id: "b", title: "New", createdAt: 2 });
      await db.saveRecording(recording("late", "a", 20));
      await db.saveRecording(recording("early", "a", 3));
      await db.saveRecording(recording("other", "b", 5));
      await db.setVerdict("late", "fixed");

      const recordings = await db.listRecordings("a");
      return {
        reports: (await db.listReports()).map((r) => r.id),
        title: (await db.getReport("a"))?.title,
        missing: await db.getReport("nope"),
        recordings: recordings.map((r) => [r.id, r.verdict]),
        fixed: await db.isFixed("a"),
        open: await db.isFixed("b"),
        blob: await recordings[1].blob.text(),
        badVerdict: await db.setVerdict("nope", "fixed").catch((e: Error) => e.message),
      };
    });

    assert.deepEqual(result, {
      reports: ["b", "a"],
      title: "Old",
      missing: undefined,
      recordings: [["early", undefined], ["late", "fixed"]],
      fixed: true,
      open: false,
      blob: "late",
      badVerdict: "No recording with id nope",
    });
  } finally {
    await browser.close();
  }
});
