"use server";

import { refresh } from "next/cache";
import { saveAccountName } from "@/lib/account-name";
import { checkNew, endOthers, explain, type Answer } from "@/lib/password";
import { cleanLine } from "@/lib/reply-rules";
import { MAX_NAME } from "@/lib/report-rules";
import { admin, getUser, userClient } from "@/lib/supabase/server";

// Every change to an account. Anyone can call these with anything, also with fields missing.

const SIGNED_OUT = { error: "You are signed out. Reload the page and sign in again." };

/** For replies, new bugs in the workspace, and the list of its members. */
export async function changeName(form: FormData): Promise<Answer> {
  const user = await getUser();
  if (!user?.email) return SIGNED_OUT;
  const name = cleanLine(form.get("name"), MAX_NAME);
  if (!name) return { error: `Enter a name of up to ${MAX_NAME} characters.` };
  // Changes nothing for someone who is in no workspace.
  const { error } = await admin().from("workspace_members").update({ name }).eq("user_id", user.id);
  if (error) throw error;
  await saveAccountName(user, name);
  refresh();
  return { saved: true };
}

export async function changePassword(form: FormData): Promise<Answer> {
  const user = await getUser();
  if (!user?.email) return SIGNED_OUT;
  const current = form.get("current");
  if (typeof current !== "string" || !current) return { error: "Enter your current password." };
  const checked = checkNew(form.get("new"));
  if ("error" in checked) return checked;

  const { auth } = await userClient();
  // updateUser() only looks at the current password when a setting of the project is on. Signing in
  // always does, and it gives this browser a new session, which stays when all others end.
  const signedIn = await auth.signInWithPassword({ email: user.email, password: current });
  if (signedIn.error) return explain(signedIn.error);
  const changed = await auth.updateUser({ password: checked.password, current_password: current });
  if (changed.error) return explain(changed.error);
  return endOthers(auth);
}
