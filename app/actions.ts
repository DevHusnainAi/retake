"use server";

import { refresh } from "next/cache";
import type { Access } from "@/lib/access-rules";
import { EXAMPLE } from "@/lib/example";
import { findReport } from "@/lib/report-access";
import { checkRecording, isToken, type NewRecording } from "@/lib/report-rules";
import { videos } from "@/lib/reports";
import { stillPath } from "@/lib/still-rules";
import { admin, getUser, type User } from "@/lib/supabase/server";
import { newToken } from "@/lib/token";
import { membershipOf } from "@/lib/workspaces";

// Every change to a report. Anyone can call these with anything, so each one
// checks the input and what the user may do, and only then writes with the secret key.

type Failed = { error: string };

/** The report, if the signed-in user may do this with it. */
async function reportFor(may: keyof Access, reportId: unknown) {
  const user = await getUser();
  const found = user && (await findReport(user, reportId));
  if (!found?.access[may]) throw new Error("Not your report");
  return found.report;
}

/** All files of a report are in its maker's folder, whoever recorded them. */
const folderOf = (owner: string, reportId: string) => `${owner}/${reportId}`;

type Checked = {
  user: User;
  recording: NewRecording;
  path: string;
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
  if (!allowed) return { error: "This report was deleted, or it belongs to another account." };

  let home: Checked["home"] = null;
  if (!found && recording.workspaceId) {
    const membership = await membershipOf(user);
    if (membership?.workspaceId !== recording.workspaceId) {
      return { error: "You are not in this workspace any more. Save it in Mine instead." };
    }
    home = { workspace_id: membership.workspaceId, maker_name: membership.name };
  }

  const report = found?.report;
  const isSaved = report?.recordings.some((r) => r.id === recording.id) ?? false;
  const bug = report?.recordings.find((r) => r.kind === "bug");
  if (!isBug && bug?.steps.length !== recording.steps.length) {
    return { error: "A retake needs the same number of steps as the bug." };
  }
  const path = `${folderOf(report?.owner ?? user.id, recording.reportId)}/${recording.id}`;
  return { user, recording, path, isSaved, home };
}

/** Step 1 of saving: addresses the browser can upload this one video and its still to. */
export async function startUpload(
  input: NewRecording,
): Promise<{ uploadUrl: string; stillUrl?: string } | { saved: true } | Failed> {
  const checked = await checkSave(input);
  if ("error" in checked) return checked;
  // An earlier try got through and only its answer was lost.
  if (checked.isSaved) return { saved: true };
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
  const { user, recording, path, home } = checked;

  const file = await videos().info(path);
  if (!file.data?.size) return { error: "The video did not arrive." };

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
  const { recordings } = await reportFor("see", reportId);
  if (verdict !== "fixed" && verdict !== "still_broken") throw new Error("Unknown result");
  const retakes = recordings.filter((r) => r.kind === "retake");
  if (!retakes.some((r) => r.id === recordingId)) throw new Error("No such retake");

  const db = admin();
  const { error } = await db.from("recordings").update({ verdict }).eq("id", recordingId);
  if (error) throw error;
  if (retakes.at(-1)?.id === recordingId) {
    const cleared = await db.from("reports").update({ fix_claimed_at: null }).eq("id", reportId);
    if (cleared.error) throw cleared.error;
  }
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
  const { owner } = await reportFor("manage", reportId);
  // Files first: if this fails, the report is still there to try again.
  // The folder also holds uploads that were never finished.
  const folder = folderOf(owner, reportId);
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
