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

/** Adds an email to someone who has none, so their reports are not only in this browser. */
export function KeepReports({ onClose }: { onClose(): void }) {
  const router = useRouter();

  async function keep(email: string, password: string) {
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
      <h2 className="text-xl font-bold">Keep your reports on any device</h2>
      <p className="mt-2 mb-5 max-w-prose text-muted">
        Add an email and a password, then sign in with them anywhere.
      </p>
      <EmailForm label="Keep my reports" isNew onSubmit={keep} />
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
    const { browserClient } = await import("@/lib/supabase/browser");
    const { error } = await browserClient().auth.signOut({ scope: "local" });
    if (error) return setProblem(explainAuth(error));
    router.replace("/");
    router.refresh();
  }
  return { signOut, problem };
}

/** The quiet line at the bottom of a page: who is signed in, and what they can do about it. */
export function Account({ user, hasReports = false }: { user: User | null; hasReports?: boolean }) {
  const [open, setOpen] = useState<"none" | "keep" | "leave">("none");
  const { signOut, problem } = useSignOut();

  const signOutButton = (
    <button
      type="button"
      className="link"
      onClick={user?.email || !hasReports ? signOut : () => setOpen("leave")}
    >
      Sign out
    </button>
  );

  return (
    <section aria-label="Account" className="text-sm text-muted">
      {open === "keep" ? (
        <div className="py-6 text-base text-ink">
          <KeepReports onClose={() => setOpen("none")} />
        </div>
      ) : open === "leave" ? (
        <div role="alert" className="py-6 text-base text-ink">
          <h2 className="text-xl font-bold">You would lose your reports</h2>
          <p className="mt-2 mb-5 max-w-prose text-muted">
            They are only kept for this browser. Without an email there is no way back to them after
            you sign out.
          </p>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary" onClick={() => setOpen("keep")}>
              Keep them with an email
            </button>
            <button type="button" className="btn btn-secondary" onClick={signOut}>
              Sign out and lose them
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setOpen("none")}>
              Stay signed in
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-6">
          {user?.email ? (
            <>
              <p className="min-w-0 break-words">Signed in as {user.email}</p>
              {signOutButton}
            </>
          ) : (
            <>
              {hasReports && (
                <button type="button" className="link" onClick={() => setOpen("keep")}>
                  Keep your reports on any device
                </button>
              )}
              <Link href="/sign-in" className="link">
                Sign in
              </Link>
              {user && signOutButton}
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
