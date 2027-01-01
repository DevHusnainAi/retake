"use server";

import { refresh } from "next/cache";
import { setSender } from "@/app/sender-actions";
import { checkNew, endOthers, explain, type Answer } from "@/lib/password";
import { getUser, userClient } from "@/lib/supabase/server";

// Every change to an account. Anyone can call these with anything, also with fields missing.

const SIGNED_OUT = { error: "You are signed out. Reload the page and sign in again." };

/** The name and the photo: for videos, comments, and the list of members of the workspace. */
export async function changeProfile(form: FormData): Promise<Answer> {
  const user = await getUser();
  if (!user?.email) return SIGNED_OUT;
  const answer = await setSender(form);
  refresh();
  if ("noPhoto" in answer && answer.noPhoto) return { error: "Your name is saved, but not the photo. Try again." };
  return answer;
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
