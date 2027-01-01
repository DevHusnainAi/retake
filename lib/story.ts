import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createHash } from "node:crypto";
import { accessTo, type Owned } from "./access-rules";
import type { Pin } from "./reply-rules";
import { isId, isToken } from "./report-rules";
import { admin, getUser, userClient } from "./supabase/server";
import type { Recording } from "./types";

// Everything that happened to a report, in one read. No videos, so it is cheap to ask for again.
// People read through row level security, share links by token only.

export type Reply = Pin & {
  /** Only for the report's maker, who may delete it. */
  id?: string;
  name: string;
  text: string;
  /** Whoever wrote it only had the link, so the name can be anything. */
  fromLink: boolean;
  /** The name of the key when an AI wrote it. */
  agent?: string | null;
  createdAt: number;
};

/** Every list is oldest first. */
export type Story = {
  title: string;
  createdAt: number;
  /** Each time "I fixed it" was pressed. `agent` is the name of the key when an AI said it. */
  claims: { at: number; agent: string | null }[];
  /** The number of a retake is its place here plus one. */
  retakes: Pick<Recording, "createdAt" | "verdict" | "verdictAt">[];
  replies: Reply[];
};

type Row = {
  title: string;
  created_at: string;
  fix_claims: { claimed_at: string; agent: string | null }[];
  recordings: { id: string; kind: Recording["kind"]; verdict: Recording["verdict"] | null; verdict_at: string | null; created_at: string }[];
  replies: (Omit<Pin, "retake"> & {
    id: string;
    name: string;
    text: string;
    from_link: boolean;
    agent: string | null;
    retake_id: string | null;
    created_at: string;
  })[];
};
const STORY = `title, created_at, fix_claims(claimed_at, agent), recordings(id, kind, verdict, verdict_at, created_at),
  replies(id, name, text, from_link, agent, retake_id, step, seconds, created_at)`;

const time = (value: string) => new Date(value).getTime();

function toStory(row: Row, canDelete: boolean): Story {
  const retakes = row.recordings.filter((r) => r.kind === "retake");
  return {
    title: row.title,
    createdAt: time(row.created_at),
    claims: row.fix_claims.map(({ claimed_at, agent }) => ({ at: time(claimed_at), agent })),
    retakes: retakes.map(({ created_at, verdict, verdict_at }) => ({
      createdAt: time(created_at),
      verdict: verdict ?? undefined,
      verdictAt: verdict_at ? time(verdict_at) : undefined,
    })),
    replies: row.replies.map(({ id, from_link, retake_id, created_at, ...reply }) => ({
      ...reply,
      ...(canDelete && { id }),
      fromLink: from_link,
      retake: retake_id === null ? null : retakes.findIndex((r) => r.id === retake_id) + 1,
      createdAt: time(created_at),
    }) as Reply),
  };
}

async function readStory(db: SupabaseClient, by: { id: string } | { share_token: string; link_on: true }) {
  const { data, error } = await db
    .from("reports")
    .select(`owner, workspace_id, ${STORY}`)
    .match(by)
    .order("claimed_at", { referencedTable: "fix_claims" })
    .order("created_at", { referencedTable: "recordings" })
    .order("created_at", { referencedTable: "replies" })
    .maybeSingle<Row & Owned>();
  if (error) throw error;
  return data;
}

/** For a signed-in user who may see the report, or null. */
export async function getStory(reportId: string): Promise<Story | null> {
  const user = await getUser();
  if (!user || !isId(reportId)) return null;
  const data = await readStory(await userClient(), { id: reportId });
  // Being able to read it here means that they are in its workspace.
  return data && toStory(data, accessTo(data, { id: user.id, workspaceId: data.workspace_id }).manage);
}

/** For a share link, or null when the link is unknown or turned off. */
export async function getSharedStory(token: string): Promise<Story | null> {
  if (!isToken(token)) return null;
  const data = await readStory(admin(), { share_token: token, link_on: true });
  return data && toStory(data, false);
}

/** For the agent of someone who may see the report. Whoever calls this has checked that. */
export async function getAgentStory(reportId: string): Promise<Story | null> {
  const data = await readStory(admin(), { id: reportId });
  return data && toStory(data, false);
}

/** Changes with every new title, reply, claim, retake and result, and says nothing about them. */
export const versionOf = (story: Story) => ({
  version: createHash("sha256").update(JSON.stringify(story)).digest("base64url").slice(0, 16),
  retakes: story.retakes.length,
});
export type Version = ReturnType<typeof versionOf>;

/** What an open page asks for again and again. Someone who may not see the story gets nothing. */
export const answerVersion = (story: Story | null) =>
  new Response(story && JSON.stringify(versionOf(story)), {
    status: story ? 200 : 404,
    headers: { "cache-control": "private, no-store" },
  });
