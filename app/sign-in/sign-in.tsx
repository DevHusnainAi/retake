"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { EmailForm } from "@/app/account";
import { Card, LoseBugs } from "./card";

/** `atRisk` counts the reports of an anonymous user, who cannot come back to them. */
export function SignIn({
  next,
  startNew,
  atRisk,
}: {
  next: string;
  /** Opens on creating an account. */
  startNew: boolean;
  atRisk: number;
}) {
  const router = useRouter();
  const [isNew, setIsNew] = useState(startNew || atRisk > 0);

  async function submit(email: string, password: string) {
    const { browserClient } = await import("@/lib/supabase/browser");
    const { auth } = browserClient();
    if (!isNew) {
      const { error } = await auth.signInWithPassword({ email, password });
      if (error) throw error;
    } else if ((await auth.getSession()).data.session) {
      // Someone who recorded without an account keeps what they made.
      const { error } = await auth.updateUser({ email, password });
      if (error) throw error;
      // The old token still says that this user is anonymous.
      const refreshed = await auth.refreshSession();
      if (refreshed.error) throw refreshed.error;
    } else {
      const { error } = await auth.signUp({ email, password });
      if (error) throw error;
    }
    router.replace(next);
    router.refresh();
  }

  return (
    <Card
      title={isNew ? "Create an account" : "Sign in"}
      about={
        /^\/(r|report)\//.test(next)
          ? "Then send your reply. You come back to the same moment."
          : isNew && atRisk > 0
            ? `Keep the ${atRisk === 1 ? "bug" : `${atRisk} bugs`} you made here, on any device.`
            : "Your bugs on any device."
      }
    >
      {!isNew && <LoseBugs count={atRisk} />}
      <EmailForm
        key={String(isNew)}
        label={isNew ? "Create account" : atRisk > 0 ? "Sign in anyway" : "Sign in"}
        isNew={isNew}
        onSubmit={submit}
      />
      {!isNew && (
        <p className="mt-2 -mb-2 text-center">
          <Link href="/forgot-password" className="link text-muted">
            Forgot password?
          </Link>
        </p>
      )}
      <p className="mt-5 flex flex-wrap items-center justify-center gap-x-2 border-t border-line pt-3 text-muted">
        {isNew ? "Have an account?" : "New here?"}
        <button type="button" className="link text-ink" onClick={() => setIsNew(!isNew)}>
          {isNew ? "Sign in" : "Create an account"}
        </button>
      </p>
    </Card>
  );
}
