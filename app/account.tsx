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
function CreateAccount({ onClose }: { onClose(): void }) {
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

export const CreateAccountDialog = ({ ref }: { ref: React.RefObject<HTMLDialogElement | null> }) => (
  <dialog
    ref={ref}
    aria-label="Create an account"
    className="pop m-auto w-[min(28rem,calc(100vw-2rem))] p-6 text-base"
  >
    <CreateAccount onClose={() => ref.current?.close()} />
  </dialog>
);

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
