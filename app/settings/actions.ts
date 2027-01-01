"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { setSender } from "@/app/sender-actions";
import { deleteFilesAndSignIn, deleteRows } from "@/lib/delete-account";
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

/** For good. The database refuses first, then the rows go, the files, and the sign-in last. */
export async function deleteAccount(form: FormData): Promise<Answer> {
  const user = await getUser();
  if (!user?.email) return SIGNED_OUT;
  const current = form.get("current");
  if (typeof current !== "string" || !current) return { error: "Enter your password." };
  const { auth } = await userClient();
  const signedIn = await auth.signInWithPassword({ email: user.email, password: current });
  if (signedIn.error) return explain(signedIn.error);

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
    return { error: "Your videos are deleted, but some files or your sign-in are not. Try again to finish." };
  }
  await auth.signOut({ scope: "local" });
  redirect("/settings/deleted");
}
