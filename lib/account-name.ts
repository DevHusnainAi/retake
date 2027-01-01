import "server-only";
import { cleanText, MAX_NAME } from "./report-rules";
import { admin, type User } from "./supabase/server";

// The name beside someone's videos and replies. Asked once and kept in their account.

/** Asks Supabase, because the token of someone who just gave a name does not have it yet. */
export async function accountName(user: User): Promise<string | undefined> {
  const { data, error } = await admin().auth.admin.getUserById(user.id);
  if (error) throw error;
  return cleanText(data.user.user_metadata.name, MAX_NAME) ?? undefined;
}

/** Their name everywhere, so also in the workspace they are in. Videos that were already made there keep the old one. */
export async function rename(user: User, name: string): Promise<void> {
  // Changes nothing for someone who is in no workspace.
  const { error } = await admin().from("workspace_members").update({ name }).eq("user_id", user.id);
  if (error) throw error;
  await saveAccountName(user, name);
}

export async function saveAccountName(user: User, name: string): Promise<void> {
  const { error } = await admin().auth.admin.updateUserById(user.id, { user_metadata: { name } });
  if (error) throw error;
}
