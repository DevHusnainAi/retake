"use client";

import { Fragment, useState } from "react";
import type { Answer } from "@/lib/password";
import { useAnswer } from "@/app/settings/use-answer";
import styles from "./account-pages.module.css";

/** Sends its fields to the server and says how that went, in the look of these pages. */
export function AnswerForm({
  name,
  action,
  label,
  busyLabel,
  done,
  empties = false,
  children,
}: {
  /** For screen readers. */
  name: string;
  action(form: FormData): Promise<Answer>;
  label: string;
  busyLabel: string;
  /** Shown when it worked. Not needed when that leads to another page. */
  done?: string;
  /** Starts again with empty fields when it worked. */
  empties?: boolean;
  children: React.ReactNode;
}) {
  const [times, setTimes] = useState(0);
  const { busy, answer, send, clear } = useAnswer(action, () => empties && setTimes((times) => times + 1));
  return (
    // Pressed before React is there, the browser sends the form itself. Never in the address.
    <form method="post" aria-label={name} className={styles.form} onSubmit={send} onChange={clear}>
      <Fragment key={times}>{children}</Fragment>
      {answer && "error" in answer && (
        <p role="alert" className={styles.bad}>
          {answer.error}
        </p>
      )}
      <button type="submit" className={styles.go} disabled={busy}>
        {busy ? busyLabel : label}
      </button>
      {done && (
        <p role="status" className={styles.done}>
          {answer && "saved" in answer && done}
        </p>
      )}
    </form>
  );
}
