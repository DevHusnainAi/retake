"use server";

import { after } from "next/server";
import { setTimeout as sleep } from "node:timers/promises";
import { explain, type Answer } from "@/lib/password";
import { admin } from "@/lib/supabase/server";

/** Every answer takes this long. Sending an email takes longer than not finding an account, and that would tell. */
const TAKES = 1200;

/** Emails a link to /new-password. Neither the answer nor its time tells whether the email has an account. */
export async function sendLink(form: FormData): Promise<Answer> {
  const email = form.get("email");
  if (typeof email !== "string" || !/^\S+@\S+$/.test(email.trim())) {
    return { error: "That email address does not look right.", field: "email" };
  }
  const sending = send(email.trim());
  // It goes on after the answer when it is slow.
  after(() => sending.catch(() => {}));
  const [answer] = await Promise.all([Promise.race([sending, sleep(TAKES, { saved: true } as const)]), sleep(TAKES)]);
  return answer;
}

async function send(email: string): Promise<Answer> {
  // Not the client with this browser's cookies: its links only work in the browser that asked.
  const { error } = await admin().auth.resetPasswordForEmail(email);
  if (!error) return { saved: true };
  if (error.code === "over_request_rate_limit") return explain(error);
  if (error.name === "AuthRetryableFetchError" && !error.status) throw error; // Supabase was not reached
  // Only an email with an account gets this far, so this stays between us and the log.
  console.error("The email for a new password was not sent:", error.status, error.code);
  return { saved: true };
}
