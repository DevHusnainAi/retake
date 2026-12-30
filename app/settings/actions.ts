"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { saveAccountName } from "@/lib/account-name";
import { deleteFilesAndSignIn, deleteRows } from "@/lib/delete-account";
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

type Auth = Awaited<ReturnType<typeof userClient>>["auth"];

/**
 * Returns what is wrong with the current password, or null. Signing in is the way to check it:
 * updateUser() only does when a setting of the project is on. It also gives this browser a new session.
 */
async function checkCurrent(auth: Auth, email: string, current: unknown): Promise<Answer | null> {
  if (typeof current !== "string" || !current) return { error: "Enter your current password." };
  const { error } = await auth.signInWithPassword({ email, password: current });
  return error && explain(error);
}

export async function changePassword(form: FormData): Promise<Answer> {
  const user = await getUser();
  if (!user?.email) return SIGNED_OUT;
  const password = form.get("new");
  if (typeof password !== "string" || password.length < MIN_PASSWORD) {
    return { error: `Choose a new password of at least ${MIN_PASSWORD} characters.` };
  }
  if (Buffer.byteLength(password) > MAX_PASSWORD) return { error: "That new password is too long." };

  const { auth } = await userClient();
  const wrong = await checkCurrent(auth, user.email, form.get("current"));
  if (wrong) return wrong;
  const changed = await auth.updateUser({ password });
  if (changed.error) return explain(changed.error);
  // A new password leaves the sessions on other devices alone.
  const others = await auth.signOut({ scope: "others" });
  if (others.error) {
    console.error(others.error);
    return { error: "Your new password is saved, but your other devices may still be signed in." };
  }
  return { saved: true };
}

export async function deleteAccount(form: FormData): Promise<Answer> {
  const user = await getUser();
  if (!user?.email) return SIGNED_OUT;
  const { auth } = await userClient();
  const wrong = await checkCurrent(auth, user.email, form.get("current"));
  if (wrong) return wrong;

  const refused = await deleteRows(user);
  if (refused === "example") return { error: "This account made the example on the home page, so it stays." };
  if (refused) {
    refresh(); // the page now explains it
    return { error: "Somebody else is in your workspace. Remove them first." };
  }
  try {
    await deleteFilesAndSignIn(user);
  } catch (error) {
    console.error(error);
    refresh();
    return { error: "Your bugs are deleted, but some files or your sign-in are not. Try again to finish." };
  }
  await auth.signOut({ scope: "local" });
  redirect("/settings/deleted");
}
