"use client";

import { useState } from "react";
import { useAction } from "./use-action";

/** A button that says what will happen, and asks, before it does anything. */
export function Ask({
  label,
  name = label,
  question,
  yes,
  action,
}: {
  label: string;
  /** For screen readers, where the label alone does not say what it is about. */
  name?: string;
  question: string;
  yes: string;
  action(): Promise<void>;
}) {
  const [asking, setAsking] = useState(false);
  const { busy, problem, run } = useAction();

  if (!asking) {
    return (
      <button type="button" aria-label={name} className="btn btn-secondary" onClick={() => setAsking(true)}>
        {label}
      </button>
    );
  }
  return (
    <div role="group" aria-label={name} className="w-full">
      <p className="text-pretty wrap-anywhere">{question}</p>
      {problem && (
        <p role="alert" className="mt-2 font-bold text-pretty">
          {problem}
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-3">
        <button type="button" autoFocus className="btn btn-secondary" disabled={busy} onClick={() => setAsking(false)}>
          Cancel
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          disabled={busy}
          onClick={() =>
            run(async () => {
              await action();
              setAsking(false);
            })
          }
        >
          {busy ? "One moment…" : yes}
        </button>
      </div>
    </div>
  );
}
