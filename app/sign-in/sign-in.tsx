"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { EmailForm } from "@/app/account";

/** `atRisk` counts the reports of an anonymous user, who cannot come back to them. */
export function SignIn({ atRisk }: { atRisk: number }) {
  const router = useRouter();

  async function signIn(email: string, password: string) {
    const { browserClient } = await import("@/lib/supabase/browser");
    const { error } = await browserClient().auth.signInWithPassword({ email, password });
    if (error) throw error;
    router.replace("/");
    router.refresh();
  }

  return (
    <>
      {atRisk > 0 && (
        <p role="alert" className="mb-6 max-w-prose rounded-2xl border border-line bg-panel p-5">
          {atRisk === 1 ? "The report" : `The ${atRisk} reports`} you made in this browser{" "}
          {atRisk === 1 ? "is" : "are"} not kept under an email. If you sign in to another account
          here, you lose {atRisk === 1 ? "it" : "them"}.{" "}
          <Link href="/" className="font-medium underline underline-offset-4">
            Go back and keep {atRisk === 1 ? "it" : "them"} first
          </Link>
        </p>
      )}
      <EmailForm label={atRisk > 0 ? "Sign in anyway" : "Sign in"} onSubmit={signIn} />
    </>
  );
}
