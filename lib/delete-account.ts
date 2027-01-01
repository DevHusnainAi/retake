import "server-only";
import { EXAMPLE } from "./example";
import { deleteFolder } from "./files";
import { admin, type User } from "./supabase/server";

/** What goes with an account. Also bugs that this person cannot see any more. */
export type Contents = { bugs: number; videos: number };

export async function contentsOf(user: User): Promise<Contents> {
  const count = { count: "exact", head: true } as const;
  const [bugs, videos] = await Promise.all([
    admin().from("reports").select("id", count).eq("owner", user.id),
    admin().from("recordings").select("id, reports!inner(owner)", count).eq("reports.owner", user.id),
  ]);
  if (bugs.error ?? videos.error) throw bugs.error ?? videos.error;
  return { bugs: bugs.count ?? 0, videos: videos.count ?? 0 };
}

/**
 * Deletes the rows, or returns why not: somebody else is in their workspace, or they made the
 * example of the home page. The database decides, so nobody can join while it does.
 */
export async function deleteRows(user: User): Promise<"members" | "example" | null> {
  const { data, error } = await admin().rpc("delete_account_data", {
    for_user: user.id,
    example_token: EXAMPLE,
  });
  if (error) throw error;
  return data;
}

/** After the rows. The sign-in goes last, so after any failure they can come back and try again. */
export async function deleteFilesAndSignIn(user: User): Promise<void> {
  await deleteFolder(user.id);
  const { error } = await admin().auth.admin.deleteUser(user.id);
  if (error && error.status !== 404) throw error; // 404: an earlier try got through
  // An upload that was still on its way.
  await deleteFolder(user.id).catch(console.error);
}
