"use client";

import { useId, useRef } from "react";
import { useAction } from "./use-action";
import styles from "./workspace.module.css";

/** A button that asks, and says what will happen, before it does anything. */
export function Ask({
  label,
  name,
  question,
  text,
  yes,
  action,
}: {
  label: string;
  /** For screen readers, where the label alone does not say what it is about. */
  name?: string;
  question: string;
  text: string;
  yes: string;
  /** Or what went wrong, in words. */
  action(): Promise<{ error: string } | void>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const { busy, problem, run } = useAction();

  const confirm = () =>
    run(async () => {
      const answer = await action();
      if (answer) return answer;
      dialog.current?.close();
    });

  return (
    <>
      <button type="button" aria-label={name} className={styles.ask} onClick={() => dialog.current?.showModal()}>
        {label}
      </button>
      <dialog ref={dialog} aria-labelledby={title} className="pop m-auto w-[min(26rem,calc(100vw-2rem))] p-5">
        <h2 id={title} className="text-lg font-semibold wrap-anywhere">
          {question}
        </h2>
        <p className="mt-1 text-pretty text-muted">{text}</p>
        {problem && (
          <p role="alert" className="mt-3 font-semibold text-pretty">
            {problem}
          </p>
        )}
        <div className="mt-5 flex gap-3 *:flex-1">
          <button type="button" className="btn btn-secondary" disabled={busy} onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          <button type="button" className="btn btn-primary" disabled={busy} onClick={confirm}>
            {busy ? "One moment…" : yes}
          </button>
        </div>
      </dialog>
    </>
  );
}
