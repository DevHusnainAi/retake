// Calls the app's own server functions as any screen would: over HTTP, with real cookies.
//
// For this it puts a page in the dev server while a test runs, which hands them to the browser.
// The page is never committed. Needs `next dev`, not a build.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { BASE, cleanUp, clip, launch, signIn } from "./cloud.mjs";

const CALLS = `"use client";
import { useEffect } from "react";
import * as replies from "@/app/reply-actions";
import * as reports from "@/app/actions";
import { linkOf, setSender } from "@/app/sender-actions";
import * as workspaces from "@/app/workspace-actions";
/** Only text and bytes can come from a test, and this action wants a form. */
function saveSender(name: string, photo?: number[]) {
  const form = new FormData();
  form.set("name", name);
  if (photo) form.set("photo", new File([new Uint8Array(photo)], "photo.jpg"));
  return setSender(form);
}
export function Calls() {
  useEffect(() => void Object.assign(window, { calls: { ...replies, ...reports, ...workspaces, linkOf, saveSender } }), []);
  return null;
}`;
const PAGE = `import { getReport, getSharedReport, listReports } from "@/lib/reports";
import { getSharedStory, getStory } from "@/lib/story";
import { getUser } from "@/lib/supabase/server";
import { getInvite, getWorkspace } from "@/lib/workspaces";
import { Calls } from "./calls";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const { report = "", workspace = "", invite = "", link = "" } = await searchParams;
  const seen = {
    workspace: await getWorkspace(),
    mine: (await getUser()) ? await listReports() : [],
    shared: workspace ? await listReports(workspace) : [],
    report: await getReport(report),
    story: await getStory(report),
    sharedStory: await getSharedStory(link),
    sharedReport: await getSharedReport(link),
    invite: await getInvite(invite),
  };
  return <><pre>{JSON.stringify(seen)}</pre><Calls /></>;
}`;

/** Runs a test and cleans up after it. `name` keeps two tests at the same time apart. */
export async function withServer(name, test) {
  const route = `e2e-${name}`;
  const folder = new URL(`../app/${route}/`, import.meta.url);
  mkdirSync(folder, { recursive: true });
  writeFileSync(new URL("calls.tsx", folder), CALLS);
  writeFileSync(new URL("page.tsx", folder), PAGE);
  const { browser, open } = await launch();

  /** Someone with a browser of their own. */
  const person = async (user) => {
    const context = await open();
    if (user) await signIn(context, user);
    const page = await context.newPage();
    const see = async (query = {}) => {
      await page.goto(`${BASE}/${route}?${new URLSearchParams(query)}`);
      return JSON.parse(await page.locator("pre").textContent());
    };
    await see();
    const call = async (name, ...args) => {
      await page.waitForFunction(() => window.calls);
      return page.evaluate(([name, args]) => window.calls[name](...args), [name, args]);
    };
    const refused = async (name, ...args) => {
      const said = await call(name, ...args).then((r) => r?.error ?? assert.fail(`${name} worked`), (e) => {
        if (e.code === "ERR_ASSERTION") throw e;
        return e.message;
      });
      assert.match(said, /Not your|another account|not in this workspace|invite link does not|already in|Add an email|Cannot remove|This link does not work|is full|Sign in to reply|signed out/, name);
    };
    /** Saves a recording the way lib/upload.ts does. */
    const save = async (recording) => {
      const started = await call("startUpload", recording);
      if (!started.uploadUrl) return started;
      const put = await fetch(started.uploadUrl, { method: "PUT", body: clip(8), headers: { "content-type": "video/mp4" } });
      assert.equal(put.status, 200);
      return call("finishUpload", recording);
    };
    return { ...user, context, page, see, call, refused, save };
  };

  try {
    await test(person);
  } finally {
    await browser.close();
    rmSync(folder, { recursive: true });
    await cleanUp();
  }
}

export const recording = (kind, reportId = randomUUID(), more = {}) => ({
  id: randomUUID(), reportId, kind, title: "A bug", duration: 8,
  steps: [1.5, 3, 5].map((t, i) => ({ id: String(i + 1), label: `Step ${i + 1}`, t })), ...more,
});
