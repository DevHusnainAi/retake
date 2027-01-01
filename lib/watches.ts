import "server-only";
import type { Found } from "./report-access";
import { admin, userClient } from "./supabase/server";

// How many people watched a video. docs/watch-count.md says what is counted, and what is not stored.

/** The count is not in this database yet. Everything else works without it. */
const isMissing = ({ code }: { code: string }) => code === "PGRST202" || code === "PGRST205";

/** A second time by the same browser changes nothing. */
export async function addWatch(report: Found, watcher: string): Promise<void> {
  const { error } = await admin()
    .from("watches")
    .upsert({ report_id: report.id, watcher }, { ignoreDuplicates: true });
  if (error && !isMissing(error)) throw error;
}

/** Of the signed-in user's own videos, by their id. One that nobody watched is not in it. */
export async function watchCounts(): Promise<Map<string, number>> {
  const { data, error } = await (await userClient()).rpc("watch_counts");
  // The videos show all the same.
  if (error && !isMissing(error)) console.error(error);
  return new Map((data ?? []).map((row: { report_id: string; watched: number }) => [row.report_id, row.watched]));
}
