// Saves a picture of the last step of both videos of the home page's example. Run it after changing lib/example.ts:
// node --env-file=.env.local e2e/example-pictures.mjs
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EXAMPLE, picture } from "../lib/example.ts";
import { stillTime } from "../lib/still-rules.ts";
import { admin, check } from "./cloud.mjs";

const { recordings } = check(await admin.from("reports").select("recordings(kind, storage_path, steps, duration)")
  .eq("share_token", EXAMPLE).order("created_at", { referencedTable: "recordings" }).single());
mkdirSync("public/example", { recursive: true });
for (const [side, kind] of [["before", "bug"], ["after", "retake"]]) {
  const { storage_path, steps, duration } = recordings.findLast((r) => r.kind === kind);
  const video = check(await admin.storage.from("videos").download(storage_path));
  const file = join(tmpdir(), `retake-example-${side}.mp4`);
  writeFileSync(file, Buffer.from(await video.arrayBuffer()));
  execFileSync("ffmpeg", ["-v", "error", "-y", "-ss", String(stillTime(steps, duration)), "-i", file, "-frames:v", "1", "-quality", "80", `public${picture(side)}`]);
  rmSync(file);
}
