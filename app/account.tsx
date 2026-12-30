"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { User } from "@/lib/supabase/server";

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

export function EmailForm({
  label,
  isNew = false,
  onSubmit,
}: {
  label: string;
  /** For a password that is being chosen now. */
  isNew?: boolean;
  onSubmit(email: string, password: string): Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  return (
    <form
      // Pressed before React is there, the browser sends the form itself. Never in the address.
      method="post"
      className="flex max-w-sm flex-col gap-4"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        setBusy(true);
        setProblem(null);
        try {
          await onSubmit(String(form.get("email")), String(form.get("password")));
        } catch (error) {
          setProblem(explainAuth(error));
          setBusy(false);
        }
      }}
    >
      <label className="font-bold">
        Email
        <input name="email" type="email" required autoComplete="email" className="field mt-1.5 block w-full" />
      </label>
      <label className="font-bold">
        Password
        <input
          name="password"
          type="password"
          required
          minLength={isNew ? 8 : undefined}
          autoComplete={isNew ? "new-password" : "current-password"}
          className="field mt-1.5 block w-full"
        />
        {isNew && <span className="mt-1.5 block text-sm font-normal text-muted">At least 8 characters.</span>}
      </label>
      {problem && (
        <p role="alert" className="font-bold">
          {problem}
        </p>
      )}
      <button type="submit" className="btn btn-primary btn-big" disabled={busy}>
        {busy ? "One moment…" : label}
      </button>
    </form>
  );
}

/** Adds an email to a guest, so their bugs are not only in this browser. */
export function CreateAccount({ onClose }: { onClose(): void }) {
  const router = useRouter();

  async function save(email: string, password: string) {
    const { browserClient } = await import("@/lib/supabase/browser");
    const { auth } = browserClient();
    const { error } = await auth.updateUser({ email, password });
    if (error) throw error;
    // The old token still says that this user is anonymous.
    await auth.refreshSession();
    onClose();
    router.refresh();
  }

  return (
    <>
      <h2 className="text-xl font-bold">Create an account</h2>
      <p className="mt-2 mb-5 max-w-prose text-muted">
        You keep the bugs you made here, and see them on any device where you sign in.
      </p>
      <EmailForm label="Create an account" isNew onSubmit={save} />
      <button type="button" className="link mt-2 text-sm text-muted" onClick={onClose}>
        Not now
      </button>
    </>
  );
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

/** The quiet line at the bottom of a page: who is signed in, and what they can do about it. */
export function Account({ user, hasReports = false }: { user: User | null; hasReports?: boolean }) {
  const [creating, setCreating] = useState(false);
  const { signOut, problem } = useSignOut();

  return (
    <section aria-label="Account" className="text-sm text-muted">
      {creating ? (
        <div className="py-6 text-base text-ink">
          <CreateAccount onClose={() => setCreating(false)} />
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-6">
          {user?.email ? (
            <>
              <p className="min-w-0 break-words">Signed in as {user.email}</p>
              <button type="button" className="link" onClick={signOut}>
                Sign out
              </button>
            </>
          ) : (
            <>
              {hasReports && (
                <button type="button" className="link" onClick={() => setCreating(true)}>
                  Create an account
                </button>
              )}
              <Link href="/sign-in" className="link">
                Sign in
              </Link>
            </>
          )}
        </div>
      )}
      {problem && (
        <p role="alert" className="mt-2 font-bold text-ink">
          {problem}
        </p>
      )}
    </section>
  );
}
