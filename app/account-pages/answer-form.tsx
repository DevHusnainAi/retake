"use client";

import { Fragment, useEffect, useId, useRef, useState } from "react";
import type { Answer } from "@/lib/password";
import { useAnswer } from "@/app/settings/use-answer";
import styles from "./account-pages.module.css";
import { Go } from "./go";
import { Says, WrongContext } from "./says";

/** Sends its fields to the server and says how that went, in the look of these pages. */
export function AnswerForm({
  ref,
  name,
  action,
  label,
  busyLabel,
  done,
  empties = false,
  disabled,
  children,
}: {
  ref?: React.RefObject<HTMLFormElement | null>;
  /** For screen readers. */
  name: string;
  action(form: FormData): Promise<Answer>;
  label: string;
  busyLabel: string;
  /** Shown when it worked. Not needed when that leads to another page. */
  done?: string;
  /** Starts again with empty fields when it worked. */
  empties?: boolean;
  /** There is nothing to send yet. */
  disabled?: boolean;
  children: React.ReactNode;
}) {
  const id = useId();
  const own = useRef<HTMLFormElement>(null);
  const form = ref ?? own;
  const [times, setTimes] = useState(0);
  const { busy, answer, send, clear } = useAnswer(action, () => empties && setTimes((times) => times + 1));
  const wrong = answer && "error" in answer ? answer : null;

  useEffect(() => {
    if (wrong?.field) form.current?.querySelector<HTMLInputElement>(`[name="${wrong.field}"]`)?.focus();
  }, [wrong, form]);

  return (
    <WrongContext value={{ wrong, id }}>
      {/* Pressed before React is there, the browser sends the form itself. Never in the address. */}
      <form ref={form} method="post" noValidate aria-label={name} className={styles.form} onSubmit={send} onChange={clear}>
        <Fragment key={times}>{children}</Fragment>
        <Says />
        <Go busy={busy} disabled={disabled}>
          {busy ? busyLabel : label}
        </Go>
        {done && (
          <p role="status" className={styles.done}>
            {answer && "saved" in answer && done}
          </p>
        )}
      </form>
    </WrongContext>
  );
}
