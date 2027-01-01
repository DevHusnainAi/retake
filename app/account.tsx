"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** What went wrong, in words, and which field of the form it is about. The codes are Supabase's. */
export function explainAuth(error: unknown): { error: string; field?: "email" | "password" | "both" } {
  console.error(error);
  switch ((error as { code?: string }).code) {
    case "email_exists":
    case "user_already_exists":
      return { error: "That email already has an account. Sign in instead.", field: "email" };
    case "invalid_credentials":
      return { error: "That email and password do not match. Try again.", field: "both" };
    case "weak_password":
      return { error: "Choose a longer password.", field: "password" };
    case "email_address_invalid":
    case "validation_failed":
      return { error: "That email address does not look right.", field: "email" };
    default:
      return { error: "That did not work. Check your connection and try again." };
  }
}

export function useSignOut() {
  const router = useRouter();
  const [problem, setProblem] = useState<string | null>(null);

  async function signOut() {
    setProblem(null);
    try {
      const { browserClient } = await import("@/lib/supabase/browser");
      const { error } = await browserClient().auth.signOut({ scope: "local" });
      if (error) throw error;
    } catch (error) {
      return setProblem(explainAuth(error).error);
    }
    router.replace("/");
    router.refresh();
  }
  return { signOut, problem };
}
