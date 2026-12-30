"use server";

import { explain, type Answer } from "@/lib/password";
import { admin } from "@/lib/supabase/server";

/** Emails a link to /new-password. The answer never tells whether the email has an account. */
export async function sendLink(form: FormData): Promise<Answer> {
  const email = form.get("email");
  if (typeof email !== "string" || !/^\S+@\S+$/.test(email.trim())) {
    return { error: "That email address does not look right." };
  }
  // Not the client with this browser's cookies: its links only work in the browser that asked.
  const { error } = await admin().auth.resetPasswordForEmail(email.trim());
  if (!error) return { saved: true };
  if (error.code === "over_request_rate_limit") return explain(error);
  if (error.name === "AuthRetryableFetchError" && !error.status) throw error; // Supabase was not reached
  // Only an email with an account gets this far, so this stays between us and the log.
  console.error("The email for a new password was not sent:", error.status, error.code);
  return { saved: true };
}
