import "server-only";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/app/settings/password-rules";
import type { userClient } from "./supabase/server";

export type Answer = { saved: true } | { error: string };
type Auth = Awaited<ReturnType<typeof userClient>>["auth"];

/** The new password, or what is wrong with it. The input can be anything. */
export function checkNew(password: unknown): { password: string } | { error: string } {
  if (typeof password !== "string" || password.length < MIN_PASSWORD) {
    return { error: `Choose a new password of at least ${MIN_PASSWORD} characters.` };
  }
  if (Buffer.byteLength(password) > MAX_PASSWORD) return { error: "That new password is too long." };
  return { password };
}

/** What Supabase says about a password, in words. */
export function explain(error: { code?: string }): { error: string } {
  switch (error.code) {
    case "invalid_credentials":
      return { error: "Your current password is not right." };
    case "otp_expired":
      return { error: "This link is too old, or it was already used. Get a new one." };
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

/** A new password leaves the sessions on other devices alone, so this ends them. */
export async function endOthers(auth: Auth): Promise<Answer> {
  const { error } = await auth.signOut({ scope: "others" });
  if (!error) return { saved: true };
  console.error(error);
  return { error: "Your new password is saved, but your other devices may still be signed in." };
}
