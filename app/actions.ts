"use server";

import { refresh } from "next/cache";
import { EXAMPLE } from "@/lib/example";
import { findByLink, findReport, reportFor } from "@/lib/report-access";
import { checkRecording, isId, isToken, LEFT_WORKSPACE, MAX_TEXT, type NewRecording } from "@/lib/report-rules";
import { cleanLine } from "@/lib/reply-rules";
import { videos } from "@/lib/reports";
import { stillPath } from "@/lib/still-rules";
import { noRoom } from "@/lib/storage-rules";
import { arrived, usedBy } from "@/lib/storage-use";
import { admin, getUser, type User } from "@/lib/supabase/server";
import { newToken } from "@/lib/token";
import { addWatch } from "@/lib/watches";
import { membershipOf } from "@/lib/workspaces";

// Every change to a report. Anyone can call these with anything, so each one
// checks the input and what the user may do, and only then writes with the secret key.

type Failed = { error: string };

/** All files of a report are in its maker's folder, whoever recorded them. */
const folderOf = (owner: string, reportId: string) => `${owner}/${reportId}`;

type Checked = {
  user: User;
  recording: NewRecording;
  path: string;
  /** Whose room it takes: the maker of the bug, whoever records. */
  owner: string;
  isSaved: boolean;
  /** Where a new bug goes. */
  home: { workspace_id: string; maker_name: string } | null;
};

async function checkSave(input: unknown): Promise<Checked | Failed> {
  const user = await getUser();
  if (!user) return { error: "You are signed out. Reload the page and try again." };
  const recording = checkRecording(input);
  if (typeof recording === "string") return { error: recording };
  const isBug = recording.kind === "bug";

  const found = await findReport(user, recording.reportId);
  // A bug that already has a report is an earlier try to save it.
  const allowed = found ? found.access[isBug ? "manage" : "see"] : isBug;
  if (!allowed) return { error: "This video was deleted, or it belongs to another account." };

  let home: Checked["home"] = null;
  if (!found && recording.workspaceId) {
    const membership = await membershipOf(user);
    if (membership?.workspaceId !== recording.workspaceId) {
      return { error: LEFT_WORKSPACE };
    }
    home = { workspace_id: membership.workspaceId, maker_name: membership.name };
  }

  const report = found?.report;
  const isSaved = report?.recordings.some((r) => r.id === recording.id) ?? false;
  const bug = report?.recordings.find((r) => r.kind === "bug");
  if (!isBug && bug?.steps.length !== recording.steps.length) {
    return { error: "The first video has other steps. Reload this page and mark them again." };
  }
  const owner = report?.owner ?? user.id;
  const path = `${folderOf(owner, recording.reportId)}/${recording.id}`;
  return { user, recording, path, owner, isSaved, home };
}

/** Step 1 of saving: addresses the browser can upload this one video and its still to. */
export async function startUpload(
  input: NewRecording,
  /** What the browser says. finishUpload looks at the real size. */
  bytes: number,
): Promise<{ uploadUrl: string; stillUrl?: string } | { saved: true } | Failed> {
  const checked = await checkSave(input);
  if ("error" in checked) return checked;
  // An earlier try got through and only its answer was lost.
  if (checked.isSaved) return { saved: true };
  const { owner, user } = checked;
  const [used, earlier] = await Promise.all([usedBy(owner), arrived(checked.path)]);
  // An earlier try that got this far is replaced.
  const full = noRoom(used - earlier, Number(bytes) || 0, owner === user.id);
  if (full) return { error: full };
  const [video, still] = await Promise.all(
    [checked.path, stillPath(checked.path)].map((path) =>
      videos().createSignedUploadUrl(path, { upsert: true }),
    ),
  );
  if (video.error) throw video.error;
  // Without a still the recording can be saved all the same.
  return { uploadUrl: video.data.signedUrl, stillUrl: still.data?.signedUrl };
}

/** Step 2: saves the recording, once its video is really in storage. */
export async function finishUpload(input: NewRecording): Promise<{ saved: true } | Failed> {
  const checked = await checkSave(input);
  if ("error" in checked) return checked;
  if (checked.isSaved) return { saved: true };
  const { user, recording, path, owner, home } = checked;

  const size = await arrived(path);
  if (!size) return { error: "The video did not arrive. Try again." };
  // Again, now that it is there: many addresses can be asked for at once, with any size.
  const full = noRoom((await usedBy(owner)) - size, size, owner === user.id);
  if (full) return { error: full };

  const db = admin();
  if (recording.kind === "bug") {
    // Does nothing when an earlier try already got this far.
    const { error } = await db.from("reports").upsert(
      {
        id: recording.reportId,
        owner: user.id,
        title: recording.title,
        share_token: newToken(),
        ...home,
      },
      { onConflict: "id", ignoreDuplicates: true },
    );
    if (error) throw error;
  }
  const { error } = await db.from("recordings").insert({
    id: recording.id,
    report_id: recording.reportId,
    kind: recording.kind,
    steps: recording.steps,
    duration: recording.duration,
    storage_path: path,
  });
  if (error) throw error;
  return { saved: true };
}

/** Saves the result of a retake. A result for the newest one also answers the developer's claim. */
export async function setVerdict(
  reportId: string,
  recordingId: string,
  verdict: "fixed" | "still_broken",
): Promise<void> {
  const { report } = await reportFor("see", reportId);
  if (verdict !== "fixed" && verdict !== "still_broken") throw new Error("Unknown result");
  const retakes = report.recordings.filter((r) => r.kind === "retake");
  if (!retakes.some((r) => r.id === recordingId)) throw new Error("No such retake");

  const db = admin();
  const { error } = await db.from("recordings").update({ verdict, verdict_at: new Date().toISOString() }).eq("id", recordingId);
  if (error) throw error;
  if (retakes.at(-1)?.id === recordingId) {
    const cleared = await db.from("reports").update({ fix_claimed_at: null }).eq("id", reportId);
    if (cleared.error) throw cleared.error;
  }
  refresh();
}

/** A new title for a shared video. Like the link, only whoever made it can change it. */
export async function renameReport(reportId: string, title: string): Promise<{ error: string } | void> {
  await reportFor("manage", reportId);
  const clean = cleanLine(title, MAX_TEXT);
  if (!clean) return { error: `A title needs 1 to ${MAX_TEXT} characters.` };
  const { error } = await admin().from("reports").update({ title: clean }).eq("id", reportId);
  if (error) throw error;
  refresh();
}

export async function setLink(reportId: string, on: boolean): Promise<void> {
  await reportFor("manage", reportId);
  const { error } = await admin()
    .from("reports")
    .update({ link_on: on === true })
    .eq("id", reportId);
  if (error) throw error;
  refresh();
}

export async function deleteReport(reportId: string): Promise<void> {
  const { report } = await reportFor("manage", reportId);
  // Files first: if this fails, the report is still there to try again.
  // The folder also holds uploads that were never finished.
  const folder = folderOf(report.owner, reportId);
  const files = await videos().list(folder, { limit: 1000 });
  if (files.error) throw files.error;
  if (files.data.length > 0) {
    const { error } = await videos().remove(files.data.map((file) => `${folder}/${file.name}`));
    if (error) throw error;
  }
  const { error } = await admin().from("reports").delete().eq("id", reportId);
  if (error) throw error;
}

/** "I fixed it", from anyone with the link. The first press keeps its time. */
export async function claimFix(token: string): Promise<void> {
  // The home page's example has a public token and has to stay fixed.
  if (!isToken(token) || token === EXAMPLE) return;
  const { error } = await admin()
    .from("reports")
    .update({ fix_claimed_at: new Date().toISOString() })
    .eq("share_token", token)
    .eq("link_on", true)
    .is("fix_claimed_at", null);
  if (error) throw error;
  refresh(); // a link that was turned off in the meantime now shows the friendly page
}

/** Someone with the link plays the video. Whoever made it does not count. */
export async function countWatch(token: string, watcher: string): Promise<void> {
  if (token === EXAMPLE || !isId(watcher)) return;
  const [report, user] = await Promise.all([findByLink(token), getUser()]);
  if (report && report.owner !== user?.id) await addWatch(report, watcher);
}
