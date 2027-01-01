"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** What went wrong, in words. The codes are Supabase's. */
export function explainAuth(error: unknown): string {
  console.error(error);
  switch ((error as { code?: string }).code) {
    case "email_exists":
    case "user_already_exists":
      return "That email already has an account.";
    case "invalid_credentials":
      return "That email and password do not match.";
    case "weak_password":
      return "Choose a longer password.";
    case "email_address_invalid":
    case "validation_failed":
      return "That email address does not look right.";
    default:
      return "That did not work. Check your connection and try again.";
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
      return setProblem(explainAuth(error));
    }
    router.replace("/");
    router.refresh();
  }
  return { signOut, problem };
}
