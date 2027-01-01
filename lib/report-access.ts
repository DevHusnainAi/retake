import "server-only";
import { accessTo, type Access, type Owned } from "./access-rules";
import { isId, isToken } from "./report-rules";
import { admin, getUser, type User } from "./supabase/server";
import type { Recording, Step } from "./types";
import { membershipOf } from "./workspaces";

export type Found = Owned & {
  id: string;
  share_token: string;
  link_on: boolean;
  /** Oldest first. */
  recordings: { id: string; kind: Recording["kind"]; steps: Step[]; duration: number }[];
};
const FOUND = "id, share_token, link_on, owner, workspace_id, recordings(id, kind, steps, duration)";

/** A report and what this user may do with it, or null when there is no such report. */
export async function findReport(
  user: User,
  reportId: unknown,
): Promise<{ report: Found; access: Access; /** In their workspace. */ name?: string } | null> {
  if (!isId(reportId)) return null;
  const [{ data: report, error }, membership] = await Promise.all([
    admin()
      .from("reports")
      .select(FOUND)
      .eq("id", reportId)
      .order("created_at", { referencedTable: "recordings" })
      .maybeSingle<Found>(),
    membershipOf(user),
  ]);
  if (error) throw error;
  if (!report) return null;
  const person = { id: user.id, workspaceId: membership?.workspaceId ?? null };
  return { report, access: accessTo(report, person), name: membership?.name };
}

/** The same, but throws unless the signed-in user may do this with it. */
export async function reportFor(may: keyof Access, reportId: unknown) {
  const user = await getUser();
  const found = user && (await findReport(user, reportId));
  if (!found?.access[may]) throw new Error("Not your report");
  return found;
}

/** The report behind a share link, or null when the link is unknown or turned off. */
export async function findByLink(token: unknown): Promise<Found | null> {
  if (!isToken(token)) return null;
  const { data, error } = await admin()
    .from("reports")
    .select(FOUND)
    .eq("share_token", token)
    .eq("link_on", true)
    .order("created_at", { referencedTable: "recordings" })
    .maybeSingle<Found>();
  if (error) throw error;
  return data;
}
