"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { explainAuth } from "@/app/account";
import { MIN_PASSWORD } from "@/app/settings/password-rules";
import styles from "./account-pages.module.css";
import { enter } from "./enter";
import { EmailField, PasswordField } from "./fields";
import { LoseBugs, Sheet, Top } from "./frame";
import { Go } from "./go";
import { Says, WrongContext, type Wrong } from "./says";
import { useInView } from "./use-in-view";

/** What is wrong before anything is sent. */
function check(email: HTMLInputElement, password: HTMLInputElement, isNew: boolean): Wrong {
  if (!email.validity.valid) return { error: "That email address does not look right.", field: "email" };
  if (!password.value) return { error: "Type your password.", field: "password" };
  if (isNew && password.value.length < MIN_PASSWORD) return { error: "Choose a longer password.", field: "password" };
  return null;
}

/** Signing in, or creating an account. `atRisk` counts the videos of a guest, who cannot come back to them. */
export function EnterForm({
  isNew = false,
  next,
  atRisk,
  beside,
}: {
  isNew?: boolean;
  next: string;
  atRisk: number;
  /** On the side of the form, where there is room. */
  beside?: React.ReactNode;
}) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [wrong, setWrong] = useState<Wrong>(null);
  useInView(form);

  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const { email, password } = event.currentTarget.elements as unknown as Record<string, HTMLInputElement>;
    const say = (wrong: Wrong) => {
      setWrong(wrong);
      (wrong?.field === "email" ? email : password).focus();
    };
    const first = check(email, password, isNew);
    if (first) return say(first);
    setWrong(null);
    setBusy(true);
    try {
      await enter(email.value, password.value, isNew);
      router.replace(next);
      router.refresh();
    } catch (error) {
      say(explainAuth(error));
      setBusy(false);
    }
  }

  const videos = atRisk === 1 ? "video" : `${atRisk} videos`;
  const about = /^\/(r|report)\//.test(next)
    ? "Then send your reply. You come back to the same moment."
    : !isNew
      ? "Sign in to see your videos on any device."
      : atRisk > 0
        ? `Create an account to keep the ${videos} you made here, on any device.`
        : "Create an account and open them on any device.";
  const query = next === "/" ? "" : `?next=${next}`;

  return (
    <>
      <Top title={isNew ? "Keep every video." : "Welcome back."} about={about} />
      <div className={styles.sides}>
        <Sheet>
          {!isNew && <LoseBugs count={atRisk}>{`Create an account to keep ${atRisk === 1 ? "it" : "them"}.`}</LoseBugs>}
          <WrongContext value={{ wrong, id }}>
            {/* Pressed before React is there, the browser sends the form itself. Never in the address. */}
            <form ref={form} method="post" noValidate className={styles.form} onSubmit={submit} onChange={() => setWrong(null)}>
              <EmailField />
              <PasswordField
                name="password"
                label="Password"
                autoComplete={isNew ? "new-password" : "current-password"}
                isNew={isNew}
                beside={
                  !isNew && (
                    <Link href="/forgot-password" className={styles.link}>
                      Forgot password?
                    </Link>
                  )
                }
              />
              <Says />
              <Go busy={busy}>
                {isNew ? (busy ? "Creating your account…" : "Create account") : busy ? "Signing in…" : atRisk > 0 ? "Sign in anyway" : "Sign in"}
              </Go>
            </form>
          </WrongContext>
          <p className={styles.swap}>
            {isNew ? "Have an account?" : "New here?"}{" "}
            <Link href={(isNew ? "/sign-in" : "/sign-up") + query} className={styles.link}>
              {isNew ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </Sheet>
        {beside}
      </div>
    </>
  );
}
