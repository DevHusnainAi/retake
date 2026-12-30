// Adds the small picture to recordings that were saved before Retake made one. Only adds files.
// Run it as often as you like: node --env-file=.env.local scripts/add-stills.mjs [share token of one report]
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { STILL_TYPE, STILL_WIDTH, stillPath, stillTime } from "../lib/still-rules.ts";

const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const videos = admin.storage.from("videos");
const check = ({ data, error }) => {
  if (error) throw error;
  return data;
};

const [token] = process.argv.slice(2);
const all = admin.from("recordings").select("storage_path, steps, duration, reports!inner(share_token)");
const recordings = check(await (token ? all.eq("reports.share_token", token) : all));
const folder = mkdtempSync(join(tmpdir(), "retake-stills-"));
const [video, still] = [join(folder, "video"), join(folder, "still.jpg")];
const count = { added: 0, had: 0, failed: 0 };
try {
  for (const { storage_path, steps, duration } of recordings) {
    const path = stillPath(storage_path);
    try {
      if ((await videos.exists(path)).data) {
        count.had++;
        continue;
      }
      rmSync(still, { force: true }); // or a video that gives none would get the one before it
      writeFileSync(video, Buffer.from(await check(await videos.download(storage_path)).arrayBuffer()));
      execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(stillTime(steps, duration)), "-i", video,
        "-frames:v", "1", "-vf", `scale='min(${STILL_WIDTH},iw)':-1`, "-q:v", "3", still]);
      check(await videos.upload(path, readFileSync(still), { contentType: STILL_TYPE }));
      count.added++;
    } catch (error) {
      count.failed++;
      console.error("No picture for one recording:", error.message);
    }
  }
} finally {
  rmSync(folder, { recursive: true });
}
console.log(`${count.added} added, ${count.had} had one, ${count.failed} failed`);
if (count.failed) process.exitCode = 1;
