import "server-only";
import { accessTo, type Access, type Owned } from "./access-rules";
import { isId } from "./report-rules";
import { admin, type User } from "./supabase/server";
import type { Recording, Step } from "./types";
import { membershipOf } from "./workspaces";

type Found = Owned & {
  id: string;
  /** Oldest first. */
  recordings: { id: string; kind: Recording["kind"]; steps: Step[] }[];
};

/** A report and what this user may do with it, or null when there is no such report. */
export async function findReport(
  user: User,
  reportId: unknown,
): Promise<{ report: Found; access: Access } | null> {
  if (!isId(reportId)) return null;
  const [{ data: report, error }, membership] = await Promise.all([
    admin()
      .from("reports")
      .select("id, owner, workspace_id, recordings(id, kind, steps)")
      .eq("id", reportId)
      .order("created_at", { referencedTable: "recordings" })
      .maybeSingle<Found>(),
    membershipOf(user),
  ]);
  if (error) throw error;
  if (!report) return null;
  const person = { id: user.id, workspaceId: membership?.workspaceId ?? null };
  return { report, access: accessTo(report, person) };
}
