"use server";

import { redirect } from "next/navigation";
import { checkNew, endOthers, explain, type Answer } from "@/lib/password";
import { userClient } from "@/lib/supabase/server";

/** Uses up the link from the email, only now, because mail scanners open links too. */
export async function choosePassword(form: FormData): Promise<Answer> {
  const checked = checkNew(form.get("new"));
  if ("error" in checked) return checked;
  const token = form.get("token");
  if (typeof token !== "string" || !token) return explain({ code: "otp_expired" });

  const { auth } = await userClient();
  const opened = await auth.verifyOtp({ type: "recovery", token_hash: token });
  if (opened.error) return explain(opened.error);
  const changed = await auth.updateUser({ password: checked.password });
  // The same password as before is fine here: now they know it.
  if (changed.error && changed.error.code !== "same_password") {
    console.error("The new password was not saved:", changed.error.status, changed.error.code);
    await auth.signOut({ scope: "local" });
    return { error: "Your new password was not saved, and this link is now used up. Get a new one." };
  }
  const ended = await endOthers(auth);
  if ("error" in ended) return ended;
  redirect("/");
}
