"use client";

import type { Answer } from "@/lib/password";
import { useAnswer } from "./use-answer";

/** Sends its fields to the server and says how that went. */
export function SettingsForm({
  name,
  action,
  label,
  busyLabel = "Saving…",
  done,
  empties = false,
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
  children: React.ReactNode;
}) {
  const { busy, answer, send, clear } = useAnswer(action, (form) => {
    // Not form.reset(): that also unticks boxes, without React knowing.
    if (empties) form.querySelectorAll("input").forEach((field) => field.name && (field.value = ""));
  });

  return (
    <form
      // Pressed before React is there, the browser sends the form itself. Never in the address.
      method="post"
      aria-label={name}
      className="flex flex-col gap-4"
      onSubmit={send}
      onChange={clear}
    >
      {children}
      <div>
        <button type="submit" className="btn btn-secondary" disabled={busy}>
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
