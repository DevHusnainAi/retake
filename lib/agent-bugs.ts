import "server-only";
import type { Agent } from "./agent-keys";
import { EXAMPLE } from "./example";
import { findReport } from "./report-access";
import { readBug } from "./reports";
import { admin, type User } from "./supabase/server";

// One bug for an agent. It may see and do what the owner of its key may.

/** Null for an unknown id and for a bug that is not theirs, so that nobody can tell which. */
export async function openBug(user: User, id: string) {
  const found = await findReport(user, id);
  if (!found?.access.see) return null;
  const bug = await readBug({ id });
  return bug && { id, ...bug, /** Has to stay as it is. */ isExample: bug.token === EXAMPLE };
}
export type OpenBug = NonNullable<Awaited<ReturnType<typeof openBug>>>;

type Written = "saved" | "refused" | "full";

/** The limit of replies is in the database, where many at once cannot get past it. */
function written(error: { code: string } | null, saved: boolean): Written {
  if (error?.code === "54000") return "full";
  if (error) throw error;
  return saved ? "saved" : "refused";
}

/** "I fixed it", with its note. Refused when that would add nothing: see agent_marks_fixed in supabase/migrations. */
export async function markFixed(agent: Agent, bug: OpenBug, note: string): Promise<Written> {
  const { data, error } = await admin().rpc("agent_marks_fixed", { for_report: bug.id, agent_name: agent.name, note });
  return written(error, data);
}

/** About the bug as a whole. */
export async function replyAs(agent: Agent, bug: OpenBug, text: string): Promise<Written> {
  const { error } = await admin()
    .from("replies")
    .insert({ report_id: bug.id, name: agent.name, agent: agent.name, text, from_link: false });
  return written(error, true);
}
