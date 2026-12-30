"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { EmailForm } from "@/app/account";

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
  const them = atRisk === 1 ? "it" : "them";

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
    <section aria-labelledby="sign-in" className="w-full max-w-100 md:rounded-2xl md:border md:border-line md:bg-soft md:p-6">
      <h1 id="sign-in" className="text-2xl font-bold">
        {isNew ? "Create an account" : "Sign in"}
      </h1>
      <p className="mt-1 mb-6 text-pretty text-muted">
        {/^\/(r|report)\//.test(next)
          ? "Then send your reply. You come back to the same moment."
          : isNew && atRisk > 0
            ? `Keep the ${atRisk === 1 ? "bug" : `${atRisk} bugs`} you made here, on any device.`
            : "Your bugs on any device."}
      </p>
      {!isNew && atRisk > 0 && (
        <p role="alert" className="mb-6 text-sm text-pretty">
          The {atRisk === 1 ? "bug" : `${atRisk} bugs`} you made in this browser{" "}
          {atRisk === 1 ? "is" : "are"} not kept under an email. If you sign in to another account here, you lose{" "}
          {them}. Create an account to keep {them}.
        </p>
      )}
      <EmailForm
        key={String(isNew)}
        label={isNew ? "Create account" : atRisk > 0 ? "Sign in anyway" : "Sign in"}
        isNew={isNew}
        onSubmit={submit}
      />
      <p className="mt-5 flex flex-wrap items-center justify-center gap-x-2 border-t border-line pt-3 text-muted">
        {isNew ? "Have an account?" : "New here?"}
        <button type="button" className="link text-ink" onClick={() => setIsNew(!isNew)}>
          {isNew ? "Sign in" : "Create an account"}
        </button>
      </p>
    </section>
  );
}
