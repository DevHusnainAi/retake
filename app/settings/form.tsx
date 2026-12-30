"use client";

import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import type { Answer } from "@/lib/password";

/** Sends its fields to the server and says how that went. */
export function SettingsForm({
  name,
  action,
  label,
  busyLabel = "Saving…",
  primary = false,
  done,
  empties = false,
  children,
}: {
  /** For screen readers. */
  name: string;
  action(form: FormData): Promise<Answer>;
  label: string;
  busyLabel?: string;
  /** The one thing to do on its page. */
  primary?: boolean;
  /** Shown when it worked. Not needed when that leads to another page. */
  done?: string;
  /** Clears what was sent when it worked. */
  empties?: boolean;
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
    <form
      // Pressed before React is there, the browser sends the form itself. Never in the address.
      method="post"
      aria-label={name}
      className="flex flex-col gap-4"
      onSubmit={send}
      onChange={() => setAnswer(null)}
    >
      {children}
      <div>
        <button type="submit" className={`btn ${primary ? "btn-primary btn-big w-full" : "btn-secondary"}`} disabled={busy}>
          {busy ? busyLabel : label}
        </button>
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
