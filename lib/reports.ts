import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { accessTo } from "./access-rules";
import { EXAMPLE } from "./example";
import { isId, isToken, statusOf, type Status } from "./report-rules";
import { admin, getUser, userClient } from "./supabase/server";
import type { Playable, Recording, Report, Step } from "./types";

// Reading reports. People read through row level security, share links by token only.

export const videos = () => admin().storage.from("videos");
const WATCH_SECONDS = 4 * 60 * 60;

type RecordingRow = {
  id: string;
  kind: Recording["kind"];
  steps: Step[];
  duration: number;
  storage_path: string;
  verdict: Recording["verdict"] | null;
  created_at: string;
};
const RECORDING = "id, kind, steps, duration, storage_path, verdict, created_at";

const time = (value: string) => new Date(value).getTime();
const maybeTime = (value: string | null) => (value === null ? null : time(value));

/** Swaps storage paths for addresses that play for a few hours. */
async function withVideos(rows: RecordingRow[]): Promise<Recording[]> {
  const { data, error } = await videos().createSignedUrls(
    rows.map((row) => row.storage_path),
    WATCH_SECONDS,
  );
  if (error) throw error;
  return rows.map(({ id, kind, steps, duration, verdict, created_at }, i) => ({
    id,
    kind,
    steps,
    duration,
    createdAt: time(created_at),
    verdict: verdict ?? undefined,
    // A missing file has no address. The player then says that the video did not load.
    video: data[i].signedUrl ?? "",
  }));
}

export type LibraryRow = Pick<
  Report,
  "id" | "title" | "createdAt" | "fixClaimedAt" | "madeBy"
> & {
  status: Status;
};

/** The signed-in user's own reports, or the ones in their workspace. Newest first. */
export async function listReports(workspaceId: string | null = null): Promise<LibraryRow[]> {
  const reports = (await userClient())
    .from("reports")
    .select("id, title, created_at, fix_claimed_at, maker_name, recordings(kind, verdict)");
  const { data, error } = await (
    workspaceId === null ? reports.is("workspace_id", null) : reports.eq("workspace_id", workspaceId)
  )
    .order("created_at", { ascending: false })
    .order("created_at", { referencedTable: "recordings" });
  if (error) throw error;
  return data
    .filter((row) => row.recordings.length > 0) // a save that stopped halfway
    .map((row) => {
      const fixClaimedAt = maybeTime(row.fix_claimed_at);
      const newest = row.recordings.filter((r) => r.kind === "retake").at(-1);
      return {
        id: row.id,
        title: row.title,
        createdAt: time(row.created_at),
        fixClaimedAt,
        madeBy: row.maker_name,
        status: statusOf(fixClaimedAt, newest),
      };
    });
}

/** Retakes are oldest first, so a retake's number never changes. */
export type FullReport = { report: Report; bug: Recording; retakes: Recording[] };

/** A report the signed-in user may see, or null. */
export async function getReport(id: string): Promise<FullReport | null> {
  const user = await getUser();
  if (!user || !isId(id)) return null;
  const { data, error } = await (await userClient())
    .from("reports")
    .select(
      `id, title, created_at, fix_claimed_at, share_token, link_on, owner, workspace_id, maker_name,
       recordings(${RECORDING})`,
    )
    .eq("id", id)
    .order("created_at", { referencedTable: "recordings" })
    .maybeSingle();
  if (error) throw error;
  if (!data?.recordings.some((r) => r.kind === "bug")) return null;
  const recordings = await withVideos(data.recordings);
  return {
    report: {
      id: data.id,
      title: data.title,
      createdAt: time(data.created_at),
      fixClaimedAt: maybeTime(data.fix_claimed_at),
      shareToken: data.share_token,
      linkOn: data.link_on,
      workspaceId: data.workspace_id,
      madeBy: data.maker_name,
      // Being able to read it here means that they are in its workspace.
      canManage: accessTo(data, { id: user.id, workspaceId: data.workspace_id }).manage,
    },
    bug: recordings.find((r) => r.kind === "bug")!,
    retakes: recordings.filter((r) => r.kind === "retake"),
  };
}

export type SharedReport = {
  title: string;
  status: Status;
  createdAt: number;
  fixClaimedAt: number | null;
  bug: Playable;
  /** The newest one only. */
  retake?: Playable;
  /** When each of them was made and what came out. No ids: those are only for the owner. */
  retakes: Pick<Recording, "createdAt" | "verdict">[];
};

/** The report behind a share link, or null when the link is unknown or turned off. */
export const findShared = cache(async (token: string) => {
  if (!isToken(token)) return null;
  const { data, error } = await admin()
    .from("reports")
    .select(`title, created_at, fix_claimed_at, recordings(${RECORDING})`)
    .eq("share_token", token)
    .eq("link_on", true)
    .order("created_at", { referencedTable: "recordings" })
    .maybeSingle();
  if (error) throw error;
  const rows: RecordingRow[] = data?.recordings ?? [];
  const bug = rows.find((r) => r.kind === "bug");
  if (!data || !bug) return null;
  const retakes = rows.filter((r) => r.kind === "retake");
  const retake = retakes.at(-1);
  const fixClaimedAt = maybeTime(data.fix_claimed_at);
  const status = statusOf(fixClaimedAt, retake && { verdict: retake.verdict ?? undefined });
  const createdAt = time(data.created_at);
  return { title: data.title as string, status, createdAt, fixClaimedAt, bug, retake, retakes };
});

/** What a share link shows, or null when the link is unknown or turned off. */
export async function getSharedReport(token: string): Promise<SharedReport | null> {
  const shared = await findShared(token);
  if (!shared) return null;
  const { title, status, createdAt, fixClaimedAt } = shared;
  const [bug, retake] = await withVideos(shared.retake ? [shared.bug, shared.retake] : [shared.bug]);
  const playable = ({ steps, duration, video }: Recording): Playable => ({ steps, duration, video });
  return {
    title,
    status,
    createdAt,
    fixClaimedAt,
    bug: playable(bug),
    retake: retake && playable(retake),
    retakes: shared.retakes.map(({ created_at, verdict }) => ({
      createdAt: time(created_at),
      verdict: verdict ?? undefined,
    })),
  };
}

/** The finished report that the home page plays, or null when it does not come quickly. */
export async function getExample() {
  // The hour is part of the key, so the addresses inside always have hours left to play.
  const hour = Math.floor(Date.now() / 3_600_000);
  const read = unstable_cache(async () => {
    const shared = await getSharedReport(EXAMPLE);
    if (!shared?.retake) throw new Error("The example report has no retake"); // errors are not kept
    return { ...shared, retake: shared.retake };
  }, ["example", EXAMPLE, String(hour)]);
  const late = new Promise<never>((_, reject) => setTimeout(reject, 3000, new Error("The example took too long")));
  try {
    return await Promise.race([read(), late]);
  } catch (error) {
    console.error(error);
    return null;
  }
}
