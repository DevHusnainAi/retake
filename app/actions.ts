"use server";

import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { checkRecording, isId, isToken, type NewRecording } from "@/lib/report-rules";
import { videos } from "@/lib/reports";
import { admin, getUser, userClient, type User } from "@/lib/supabase/server";

// Every change to a report. Anyone can call these with anything, so each one
// checks the input and the owner itself, and only then writes with the secret key.

type Failed = { error: string };

/** The user, if this report is theirs. Row level security hides everyone else's. */
async function ownerOf(reportId: unknown): Promise<User | null> {
  const user = await getUser();
  if (!user || !isId(reportId)) return null;
  const { data, error } = await (await userClient())
    .from("reports")
    .select("id")
    .eq("id", reportId)
    .maybeSingle();
  if (error) throw error;
  return data && user;
}

const folderOf = (user: User, reportId: string) => `${user.id}/${reportId}`;

type Checked = { user: User; recording: NewRecording; path: string; isSaved: boolean };

async function checkSave(input: unknown): Promise<Checked | Failed> {
  const user = await getUser();
  if (!user) return { error: "You are signed out. Reload the page and try again." };
  const recording = checkRecording(input);
  if (typeof recording === "string") return { error: recording };

  const { data: report, error } = await admin()
    .from("reports")
    .select("owner, recordings(id, kind, steps)")
    .eq("id", recording.reportId)
    .maybeSingle();
  if (error) throw error;
  if (report ? report.owner !== user.id : recording.kind === "retake") {
    return { error: "This report was deleted, or it belongs to another account." };
  }
  const isSaved = report?.recordings.some((r) => r.id === recording.id) ?? false;
  const bug = report?.recordings.find((r) => r.kind === "bug");
  if (recording.kind === "retake" && bug?.steps.length !== recording.steps.length) {
    return { error: "A retake needs the same number of steps as the bug." };
  }
  const path = `${folderOf(user, recording.reportId)}/${recording.id}`;
  return { user, recording, path, isSaved };
}

/** Step 1 of saving: an address the browser can upload this one video to. */
export async function startUpload(
  input: NewRecording,
): Promise<{ uploadUrl: string } | { saved: true } | Failed> {
  const checked = await checkSave(input);
  if ("error" in checked) return checked;
  // An earlier try got through and only its answer was lost.
  if (checked.isSaved) return { saved: true };
  const { data, error } = await videos().createSignedUploadUrl(checked.path, { upsert: true });
  if (error) throw error;
  return { uploadUrl: data.signedUrl };
}

/** Step 2: saves the recording, once its video is really in storage. */
export async function finishUpload(input: NewRecording): Promise<{ saved: true } | Failed> {
  const checked = await checkSave(input);
  if ("error" in checked) return checked;
  if (checked.isSaved) return { saved: true };
  const { user, recording, path } = checked;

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
        share_token: randomBytes(24).toString("base64url"),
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
  if (!(await ownerOf(reportId)) || !isId(recordingId)) throw new Error("Not your report");
  if (verdict !== "fixed" && verdict !== "still_broken") throw new Error("Unknown result");
  const db = admin();
  const retakes = await db
    .from("recordings")
    .select("id")
    .eq("report_id", reportId)
    .eq("kind", "retake")
    .order("created_at", { ascending: false });
  if (retakes.error) throw retakes.error;
  if (!retakes.data.some((r) => r.id === recordingId)) throw new Error("No such retake");

  const { error } = await db.from("recordings").update({ verdict }).eq("id", recordingId);
  if (error) throw error;
  if (retakes.data[0].id === recordingId) {
    const cleared = await db.from("reports").update({ fix_claimed_at: null }).eq("id", reportId);
    if (cleared.error) throw cleared.error;
  }
  refresh();
}

export async function setLink(reportId: string, on: boolean): Promise<void> {
  if (!(await ownerOf(reportId))) throw new Error("Not your report");
  const { error } = await admin()
    .from("reports")
    .update({ link_on: on === true })
    .eq("id", reportId);
  if (error) throw error;
  refresh();
}

export async function deleteReport(reportId: string): Promise<void> {
  const user = await ownerOf(reportId);
  if (!user) throw new Error("Not your report");
  // Files first: if this fails, the report is still there to try again.
  // The folder also holds uploads that were never finished.
  const folder = folderOf(user, reportId);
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
  if (!isToken(token)) return;
  const { error } = await admin()
    .from("reports")
    .update({ fix_claimed_at: new Date().toISOString() })
    .eq("share_token", token)
    .eq("link_on", true)
    .is("fix_claimed_at", null);
  if (error) throw error;
  refresh(); // a link that was turned off in the meantime now shows the friendly page
}
