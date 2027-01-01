import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import { REACTIONS } from "@/app/r/[token]/people";
import { accessTo, type Person } from "./access-rules";
import type { Comment, Commenter } from "./library-rules";
import { isId, isToken, needOf, statusOf, type Need, type Status } from "./report-rules";
import { senderOf } from "./sender";
import { stillPath } from "./still-rules";
import { admin, getUser, userClient, type User } from "./supabase/server";
import type { Playable, Recording, Report, Sender, Step } from "./types";
import { membershipOf } from "./workspaces";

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
  verdict_at: string | null;
  created_at: string;
};
const RECORDING = "id, kind, steps, duration, storage_path, verdict, verdict_at, created_at";

const time = (value: string) => new Date(value).getTime();
const maybeTime = (value: string | null) => (value === null ? null : time(value));

/** Swaps storage paths for addresses that work for a few hours. */
async function withVideos(rows: RecordingRow[]): Promise<Recording[]> {
  const { data, error } = await videos().createSignedUrls(
    rows.flatMap((row) => [row.storage_path, stillPath(row.storage_path)]),
    WATCH_SECONDS,
  );
  if (error) throw error;
  return rows.map(({ id, kind, steps, duration, verdict, verdict_at, created_at }, i) => ({
    id,
    kind,
    steps,
    duration,
    createdAt: time(created_at),
    verdict: verdict ?? undefined,
    verdictAt: maybeTime(verdict_at) ?? undefined,
    // A missing file has no address. The player then says that the video did not load.
    video: data[2 * i].signedUrl ?? "",
    // Recordings from before there were stills have none.
    still: data[2 * i + 1].signedUrl || undefined,
  }));
}

export type ReportRow = Pick<Report, "id" | "title" | "createdAt" | "madeBy"> & {
  status: Status;
  need: Need | null;
  /** The names of the bug's steps. */
  steps: string[];
  /** Storage paths of the bug and of its newest retake. */
  bugPath: string;
  retakePath: string | null;
  /** The token of its share link. Null while the link is off. */
  link: string | null;
  /** Of the first recording, in seconds. */
  duration: number;
  /** Everyone who commented or reacted, the first one first. */
  people: Commenter[];
  /** Who made it. Not for the browser. */
  owner: string;
  /** How many comments, without the reactions. */
  comments: number;
  /** The two newest comments, the newest first. */
  latest: Comment[];
};

/** The signed-in user's own reports, or the ones in their workspace. Newest first. */
export const listReports = async (workspaceId: string | null = null) => readReports(await userClient(), workspaceId);

/** Both places of someone who has no cookie here, because their agent asks. */
export async function listReportsOf(user: User): Promise<ReportRow[]> {
  const workspaceId = (await membershipOf(user))?.workspaceId ?? null;
  const person = { id: user.id, workspaceId };
  const places = workspaceId === null ? [null] : [null, workspaceId];
  return (await Promise.all(places.map((place) => readReports(admin(), place, person)))).flat();
}

/** `person` is needed with a client that skips row level security. */
async function readReports(db: SupabaseClient, workspaceId: string | null, person?: Person): Promise<ReportRow[]> {
  const all = db
    .from("reports")
    .select(
      "id, owner, workspace_id, title, created_at, fix_claimed_at, share_token, link_on, maker_name, recordings(kind, verdict, steps, duration, storage_path, created_at), replies(name, agent, text, created_at)",
    );
  const reports = person && workspaceId === null ? all.eq("owner", person.id) : all;
  const { data, error } = await (
    workspaceId === null ? reports.is("workspace_id", null) : reports.eq("workspace_id", workspaceId)
  )
    .order("created_at", { ascending: false })
    .order("created_at", { referencedTable: "recordings" })
    .order("created_at", { referencedTable: "replies" });
  if (error) throw error;
  return data.flatMap((row) => {
    if (person && !accessTo(row, person).see) return [];
    const bug = row.recordings.find((r) => r.kind === "bug");
    if (!bug) return []; // a save that stopped halfway
    const fixClaimedAt = maybeTime(row.fix_claimed_at);
    const newest = row.recordings.filter((r) => r.kind === "retake").at(-1);
    return {
      id: row.id,
      title: row.title,
      createdAt: time(row.created_at),
      madeBy: row.maker_name,
      status: statusOf(fixClaimedAt, newest),
      need: needOf(fixClaimedAt, newest && { verdict: newest.verdict, createdAt: time(newest.created_at) }),
      steps: (bug.steps as Step[]).map((step) => step.label),
      bugPath: bug.storage_path,
      retakePath: newest?.storage_path ?? null,
      link: row.link_on ? row.share_token : null,
      duration: bug.duration,
      people: peopleOf(row.replies),
      owner: row.owner,
      ...commentsOf(row.replies),
    };
  });
}

/** The comments among these replies, which are oldest first. */
function commentsOf(replies: { name: string; agent: string | null; text: string; created_at: string }[]) {
  const said = replies.filter(({ text }) => !REACTIONS.includes(text));
  const latest = said.slice(-2).reverse().map(({ name, agent, text, created_at }) => ({ name, agent, text, at: time(created_at) }));
  return { comments: said.length, latest };
}

/** Who wrote these comments, which are oldest first. */
function peopleOf(replies: { name: string; agent: string | null; text: string; created_at: string }[]): Commenter[] {
  const people = new Map<string, Commenter>();
  for (const { name, agent, text, created_at } of replies) {
    const last = REACTIONS.includes(text) ? (people.get(name)?.last ?? null) : time(created_at);
    people.set(name, { name, agent, last });
  }
  return [...people.values()];
}

/** Retakes are oldest first, so a retake's number never changes. */
export type FullReport = { report: Report; bug: Recording; retakes: Recording[]; /** Who recorded it. */ sender: Sender | null };

/** A report the signed-in user may see, or null. */
export const getReport = async (id: string) => (isId(id) ? readOwn({ id }) : null);

/** The same by the token of its link, also while that is off. Null for everyone who only has the link. */
export const getOwnByToken = async (token: string) => (isToken(token) ? readOwn({ share_token: token }) : null);

/** Row level security decides who finds it. */
async function readOwn(by: { id: string } | { share_token: string }): Promise<FullReport | null> {
  const user = await getUser();
  if (!user) return null;
  const { data, error } = await (await userClient())
    .from("reports")
    .select(
      `id, title, created_at, fix_claimed_at, share_token, link_on, owner, workspace_id, maker_name,
       recordings(${RECORDING})`,
    )
    .match(by)
    .order("created_at", { referencedTable: "recordings" })
    .maybeSingle();
  if (error) throw error;
  if (!data?.recordings.some((r) => r.kind === "bug")) return null;
  const [recordings, sender] = await Promise.all([
    withVideos(data.recordings),
    senderOf(data.owner, data.maker_name),
  ]);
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
    sender,
  };
}

export type SharedReport = {
  title: string;
  sender: Sender | null;
  status: Status;
  bug: Playable;
  /** The newest one only. */
  retake?: Playable;
};

/** The report behind a share link, or null when the link is unknown or turned off. */
export const findShared = cache(async (token: string) =>
  isToken(token) ? readBug({ share_token: token, link_on: true }) : null,
);

/** One report without addresses of its videos. Whoever calls this has checked who may see it. */
export async function readBug(by: { id: string } | { share_token: string; link_on: true }) {
  const { data, error } = await admin()
    .from("reports")
    .select(`owner, maker_name, title, created_at, share_token, link_on, fix_claimed_at, recordings(${RECORDING})`)
    .match(by)
    .order("created_at", { referencedTable: "recordings" })
    .maybeSingle();
  if (error) throw error;
  const rows: RecordingRow[] = data?.recordings ?? [];
  const bug = rows.find((r) => r.kind === "bug");
  if (!data || !bug) return null;
  const retakes = rows.filter((r) => r.kind === "retake");
  const retake = retakes.at(-1);
  const fixClaimedAt = maybeTime(data.fix_claimed_at);
  const newest = retake && { verdict: retake.verdict ?? undefined, createdAt: time(retake.created_at) };
  return {
    owner: data.owner as string,
    makerName: data.maker_name as string | null,
    title: data.title as string,
    createdAt: time(data.created_at),
    token: data.share_token as string,
    linkOn: data.link_on as boolean,
    status: statusOf(fixClaimedAt, newest),
    need: needOf(fixClaimedAt, newest),
    bug,
    retake,
    retakes,
  };
}

/** What a share link shows, or null when the link is unknown or turned off. */
export async function getSharedReport(token: string): Promise<SharedReport | null> {
  const shared = await findShared(token);
  if (!shared) return null;
  const { title, status } = shared;
  const [[bug, retake], sender] = await Promise.all([
    withVideos(shared.retake ? [shared.bug, shared.retake] : [shared.bug]),
    senderOf(shared.owner, shared.makerName),
  ]);
  const playable = ({ steps, duration, video, still }: Recording): Playable => ({ steps, duration, video, still });
  return {
    title,
    sender,
    status,
    bug: playable(bug),
    retake: retake && playable(retake),
  };
}

/** Whether this browser has a library to go back to. */
export async function hasVideos(): Promise<boolean> {
  const { count, error } = await (await userClient()).from("reports").select("id", { count: "exact", head: true });
  if (error) console.error(error);
  return !!count;
}
