"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import type { Answer } from "./actions";

/** Sends its fields to the server and says how that went. */
export function SettingsForm({
  name,
  action,
  label,
  busyLabel = "Saving…",
  done,
  empties = false,
  beside,
  children,
}: {
  /** For screen readers. */
  name: string;
  action(form: FormData): Promise<Answer>;
  label: string;
  busyLabel?: string;
  /** Shown when it worked. Not needed when that leads to another page. */
  done?: string;
  /** Clears what was sent when it worked. */
  empties?: boolean;
  /** Next to the button, while nothing is being sent. */
  beside?: React.ReactNode;
  children: React.ReactNode;
}) {
  const [busy, start] = useTransition();
  const [answer, setAnswer] = useState<Answer | null>(null);

  function send(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (busy) return;
    setAnswer(null);
    start(async () => {
      try {
        const answered = await action(new FormData(form));
        setAnswer(answered);
        // Not form.reset(): that also unticks boxes, without React knowing.
        if (empties && "saved" in answered) form.querySelectorAll("input").forEach((field) => field.name && (field.value = ""));
      } catch (error) {
        unstable_rethrow(error); // a redirect
        console.error(error);
        setAnswer({ error: "That did not work. Check your connection and try again." });
      }
    });
  }

  return (
    <form aria-label={name} className="flex flex-col gap-4" onSubmit={send} onChange={() => setAnswer(null)}>
      {children}
      <div>
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="btn btn-secondary" disabled={busy}>
            {busy ? busyLabel : label}
          </button>
          {!busy && beside}
        </div>
        <p role="status" className="mt-3 text-pretty empty:mt-0">
          {answer && "saved" in answer && done}
        </p>
        {answer && "error" in answer && (
          <p role="alert" className="mt-3 font-bold text-pretty">
            {answer.error}
          </p>
        )}
      </div>
    </form>
  );
}
