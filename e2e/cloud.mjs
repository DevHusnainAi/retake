// Test users, reports and videos in the real Supabase project, and the clean-up.
// Start the app first (npx next dev -p 3101), then: node --env-file=.env.local e2e/access.mjs
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { execFileSync } from "node:child_process";
import { randomBytes, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { chromium } from "playwright-core";

export const BASE = process.env.BASE_URL ?? "http://localhost:3101";
export const SHOTS = process.env.SHOTS ?? "/tmp/shots";
mkdirSync(SHOTS, { recursive: true });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publicKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const plain = { auth: { persistSession: false, autoRefreshToken: false } };
export const admin = createClient(url, process.env.SUPABASE_SECRET_KEY, plain);
export const stranger = () => createClient(url, publicKey, plain);

export const check = ({ data, error }) => {
  if (error) throw error;
  return data;
};

const users = new Set();
/** Everything this run made is deleted by cleanUp(), also what the app made for this user. */
export const remember = (userId) => users.add(userId);

/** A user with an email. Made with the secret key, because Supabase allows few anonymous sign-ins an hour. */
export async function makeUser() {
  const email = `retake-${randomUUID()}@example.com`;
  const password = randomUUID();
  const { user } = check(await admin.auth.admin.createUser({ email, password, email_confirm: true }));
  remember(user.id);
  const client = stranger();
  const { session } = check(await client.auth.signInWithPassword({ email, password }));
  return { id: user.id, client, session, email, password };
}

/** Only for checks about anonymous users: this computer can make 30 an hour. */
export async function makeAnonymous() {
  const client = stranger();
  const { user, session } = check(await client.auth.signInAnonymously());
  remember(user.id);
  return { id: user.id, client, session };
}

/** Signs a browser context in as this user, with the same cookies the app writes. */
export async function signIn(context, { session }) {
  let jar = [];
  const client = createServerClient(url, publicKey, {
    cookies: { getAll: () => [], setAll: (all) => (jar = all) },
  });
  check(await client.auth.setSession(session));
  await context.addCookies(jar.map(({ name, value }) => ({ name, value, url: BASE })));
}

/** Who is signed in in this context, so that cleanUp() can find a user the app made. */
export async function userIn(context) {
  const cookies = await context.cookies(BASE);
  const client = createServerClient(url, publicKey, {
    cookies: { getAll: () => cookies, setAll() {} },
  });
  const { data } = await client.auth.getUser();
  if (data.user) remember(data.user.id);
  return data.user;
}

/** A 1280x720 video with a running clock, about as heavy as a real one. */
export function clip(seconds) {
  const file = `${SHOTS}/clip-${seconds}.mp4`;
  if (!existsSync(file)) {
    execFileSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", `testsrc2=s=1280x720:r=24:d=${seconds}`,
      "-f", "lavfi", "-i", `sine=d=${seconds}`, "-c:v", "libx264", "-preset", "veryfast", "-b:v", "3M",
      "-pix_fmt", "yuv420p", "-g", "48", "-c:a", "aac", "-movflags", "+faststart", file]);
  }
  return readFileSync(file);
}

const step = (t, i) => ({ id: String(i + 1), label: `Step number ${i + 1}`, t });

export async function addRecording(user, reportId, kind, seconds, times, verdict = null) {
  const id = randomUUID();
  const path = `${user.id}/${reportId}/${id}`;
  check(await admin.storage.from("videos").upload(path, clip(seconds), { contentType: "video/mp4" }));
  check(await admin.from("recordings").insert({
    id, report_id: reportId, kind, steps: times.map(step), duration: seconds, storage_path: path, verdict,
  }));
  return { id, path };
}

export async function addReport(user, title, seconds = 8, times = [1.5, 3, 5]) {
  const id = randomUUID();
  const token = randomBytes(24).toString("base64url");
  check(await admin.from("reports").insert({ id, owner: user.id, title, share_token: token }));
  return { id, token, bug: await addRecording(user, id, "bug", seconds, times) };
}

/** What the app saved for whoever is signed in in this context, oldest first. */
export async function savedBy(context) {
  const user = await userIn(context);
  if (!user) return [];
  return check(await admin.from("recordings")
    .select("*, reports!inner(owner, title)").eq("reports.owner", user.id).order("created_at"));
}

/** The saved video as an object URL, because a page cannot read the pixels of another site's video. */
export async function videoUrl(page, row) {
  const { signedUrl } = check(await admin.storage.from("videos").createSignedUrl(row.storage_path, 600));
  return page.evaluate(async (url) => URL.createObjectURL(await (await fetch(url)).blob()), signedUrl);
}

export async function filesOf(userId) {
  const videos = admin.storage.from("videos");
  // A folder for each report, and maybe their photo. A folder has no id.
  const lists = await Promise.all(check(await videos.list(userId)).map(async ({ id, name }) =>
    id ? [`${userId}/${name}`] : check(await videos.list(`${userId}/${name}`)).map((f) => `${userId}/${name}/${f.name}`)));
  return lists.flat();
}

export async function cleanUp() {
  const count = users.size;
  for (let tries = 1; users.size; tries++) {
    try {
      // Newest first: a workspace's owner can only go after the members' reports.
      for (const id of [...users].reverse()) {
        const files = await filesOf(id);
        if (files.length) check(await admin.storage.from("videos").remove(files));
        const { error } = await admin.auth.admin.deleteUser(id); // its rows go with it
        if (error && error.status !== 404) throw error; // 404: an earlier try got through
        users.delete(id);
      }
    } catch (error) {
      console.log("clean-up failed, test users left:", [...users].join(" "));
      if (tries === 5) throw error;
      await new Promise((done) => setTimeout(done, 3000));
    }
  }
  console.log("cleaned up", count, "test users");
}

export async function launch(options) {
  const browser = await chromium.launch({
    ...options,
    channel: "chrome",
    args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  });
  const open = async (options = {}) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 860 }, ...options });
    context.setDefaultTimeout(10_000);
    context.on("weberror", (e) => console.log("PAGE ERROR", e.error().message));
    context.on("console", (m) => {
      // Signed addresses must not end up in a log.
      if (m.type() === "error") console.log("CONSOLE", m.text().replaceAll(/https?:\S+/g, "<url>").slice(0, 300));
    });
    return context;
  };
  return { browser, open };
}

export const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
export const button = (page, name) => page.getByRole("button", { name, exact: true });
