import "server-only";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/app/settings/password-rules";
import type { userClient } from "./supabase/server";

/** `field` is the name of the one to change. "link" is the one from the email. */
export type Answer = { saved: true } | { error: string; field?: string };
type Auth = Awaited<ReturnType<typeof userClient>>["auth"];

/** The new password, or what is wrong with it. The input can be anything. */
export function checkNew(password: unknown): { password: string } | { error: string; field: string } {
  if (typeof password !== "string" || password.length < MIN_PASSWORD) {
    return { error: `Choose a new password of at least ${MIN_PASSWORD} characters.`, field: "new" };
  }
  if (Buffer.byteLength(password) > MAX_PASSWORD) return { error: "That new password is too long.", field: "new" };
  return { password };
}

/** What Supabase says about a password, in words. */
export function explain(error: { code?: string }): { error: string; field?: string } {
  switch (error.code) {
    case "invalid_credentials":
      return { error: "Your current password is not right.", field: "current" };
    case "otp_expired":
      return { error: "This link is too old, or it was already used. Get a new one.", field: "link" };
    case "same_password":
      return { error: "The new password is the same as the current one.", field: "new" };
    case "weak_password":
      return { error: "That password is too easy to guess. Choose another one.", field: "new" };
    case "over_request_rate_limit":
      return { error: "Too many tries. Wait a few minutes and try again." };
    default:
      throw error;
  }
}

/** A new password leaves the sessions on other devices alone, so this ends them. */
export async function endOthers(auth: Auth): Promise<Answer> {
  const { error } = await auth.signOut({ scope: "others" });
  if (!error) return { saved: true };
  console.error(error);
  return { error: "Your new password is saved, but your other devices may still be signed in." };
}
