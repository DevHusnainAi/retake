"use server";

import { refresh } from "next/cache";
import { saveAccountName } from "@/lib/account-name";
import { cleanLine } from "@/lib/reply-rules";
import { MAX_NAME } from "@/lib/report-rules";
import { admin, getUser, userClient } from "@/lib/supabase/server";
import { MAX_PASSWORD, MIN_PASSWORD } from "./password-rules";

// Every change to an account. Anyone can call these with anything, also with fields missing.

export type Answer = { saved: true } | { error: string };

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

/** What Supabase says about a password, in words. */
function explain(error: { code?: string }): Answer {
  switch (error.code) {
    case "invalid_credentials":
      return { error: "Your current password is not right." };
    case "same_password":
      return { error: "The new password is the same as the current one." };
    case "weak_password":
      return { error: "That password is too easy to guess. Choose another one." };
    case "over_request_rate_limit":
      return { error: "Too many tries. Wait a few minutes and try again." };
    default:
      throw error;
  }
}

export async function changePassword(form: FormData): Promise<Answer> {
  const user = await getUser();
  if (!user?.email) return SIGNED_OUT;
  const [current, password] = [form.get("current"), form.get("new")];
  if (typeof current !== "string" || !current) return { error: "Enter your current password." };
  if (typeof password !== "string" || password.length < MIN_PASSWORD) {
    return { error: `Choose a new password of at least ${MIN_PASSWORD} characters.` };
  }
  if (Buffer.byteLength(password) > MAX_PASSWORD) return { error: "That new password is too long." };

  const { auth } = await userClient();
  // updateUser() only looks at the current password when a setting of the project is on. Signing in
  // always does, and it gives this browser a new session, which stays when all others end.
  const signedIn = await auth.signInWithPassword({ email: user.email, password: current });
  if (signedIn.error) return explain(signedIn.error);
  const changed = await auth.updateUser({ password, current_password: current });
  if (changed.error) return explain(changed.error);
  const others = await auth.signOut({ scope: "others" });
  if (others.error) {
    console.error(others.error);
    return { error: "Your new password is saved, but your other devices may still be signed in." };
  }
  return { saved: true };
}
