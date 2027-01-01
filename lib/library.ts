import "server-only";
import type { Bug } from "./library-rules";
import { listReports } from "./reports";
import { signStills } from "./stills";
import { getUser } from "./supabase/server";
import { watchCounts } from "./watches";

/** Every bug in "Mine", or in this workspace, with its pictures. Newest first. */
export async function getLibrary(workspaceId: string | null): Promise<Bug[]> {
  const [rows, counts, user] = await Promise.all([listReports(workspaceId), watchCounts(), getUser()]);
  const paths = rows.flatMap(({ bugPath, retakePath }) => (retakePath ? [bugPath, retakePath] : [bugPath]));
  const stills = await signStills(paths).catch((error) => {
    console.error(error);
    return []; // the bugs still show, with plain frames
  });
  const stillOf = new Map(paths.map((path, i) => [path, stills[i] ?? null]));
  // The maker's id stays here, and the paths, which hold it.
  return rows.map(({ bugPath, retakePath, owner, ...row }) => ({
    ...row,
    // Renaming and deleting, as on the video's own page: see access-rules.ts.
    manage: owner === user?.id,
    watched: counts.get(row.id) ?? 0,
    before: stillOf.get(bugPath) ?? null,
    after: retakePath === null ? null : { still: stillOf.get(retakePath) ?? null },
  }));
}
