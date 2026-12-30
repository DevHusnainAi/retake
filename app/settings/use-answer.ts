import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import type { Answer } from "@/lib/password";

/** Sends a form to the server, and keeps what it answered. */
export function useAnswer(action: (form: FormData) => Promise<Answer>, onSaved?: (form: HTMLFormElement) => void) {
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
        if ("saved" in answered) onSaved?.(form);
      } catch (error) {
        unstable_rethrow(error); // a redirect
        console.error(error);
        setAnswer({ error: "That did not work. Check your connection and try again." });
      }
    });
  }

  return { busy, answer, send, clear: () => setAnswer(null) };
}
