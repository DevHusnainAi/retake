"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { explainAuth } from "@/app/account";
import styles from "@/app/account-pages/account-pages.module.css";
import { EmailField, PasswordField } from "@/app/account-pages/fields";
import { LoseBugs, Sheet, Top } from "@/app/account-pages/frame";
import { MIN_PASSWORD } from "@/app/settings/password-rules";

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
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    document.title = `${isNew ? "Create an account" : "Sign in"} · Retake`;
  }, [isNew]);

  async function enter(email: string, password: string) {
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

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const { email, password } = event.currentTarget.elements as unknown as Record<string, HTMLInputElement>;
    const [wrong, says] = !email.validity.valid
      ? [email, "That email address does not look right."]
      : !password.value
        ? [password, "Type your password."]
        : isNew && password.value.length < MIN_PASSWORD
          ? [password, "Choose a longer password."]
          : [null, null];
    setProblem(says);
    if (wrong) return wrong.focus();
    setBusy(true);
    try {
      await enter(email.value, password.value);
    } catch (error) {
      setProblem(explainAuth(error));
      setBusy(false);
    }
  }

  const bugs = atRisk === 1 ? "video" : `${atRisk} videos`;
  const about = /^\/(r|report)\//.test(next)
    ? "Then send your reply. You come back to the same moment."
    : !isNew
      ? "Sign in to see your videos on any device."
      : atRisk > 0
        ? `Create an account to keep the ${bugs} you made here, on any device.`
        : "Create an account and open them on any device.";

  return (
    <>
      <Top key={String(isNew)} title={isNew ? "Keep every video." : "Welcome back."} about={about} />
      <Sheet>
        {!isNew && <LoseBugs count={atRisk} />}
        {/* Pressed before React is there, the browser sends the form itself. Never in the address. */}
        <form method="post" noValidate className={styles.form} onSubmit={submit}>
          <EmailField />
          <PasswordField
            name="password"
            label="Password"
            autoComplete={isNew ? "new-password" : "current-password"}
            hint={isNew ? `At least ${MIN_PASSWORD} characters` : undefined}
            beside={
              !isNew && (
                <Link href="/forgot-password" className={styles.link}>
                  Forgot password?
                </Link>
              )
            }
          />
          {problem && (
            <p role="alert" className={styles.bad}>
              {problem}
            </p>
          )}
          <button type="submit" className={styles.go} disabled={busy}>
            {busy ? "One moment…" : isNew ? "Create account" : atRisk > 0 ? "Sign in anyway" : "Sign in"}
          </button>
        </form>
        <p className={styles.swap}>
          {isNew ? "Have an account?" : "New here?"}{" "}
          <button
            type="button"
            className={styles.link}
            onClick={() => {
              setIsNew(!isNew);
              setProblem(null);
            }}
          >
            {isNew ? "Sign in" : "Create an account"}
          </button>
        </p>
      </Sheet>
    </>
  );
}
