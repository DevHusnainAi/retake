"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useAction } from "@/app/workspace/use-action";
import css from "./dialog.module.css";
import { Icon, type IconName } from "./icons";

/** The arrow keys, Home and End go between its two buttons. */
function onKeyDown({ key, currentTarget }: React.KeyboardEvent<HTMLElement>) {
  const [keep, yes] = currentTarget.querySelectorAll("button");
  const next = { ArrowLeft: keep, ArrowUp: keep, Home: keep, ArrowRight: yes, ArrowDown: yes, End: yes }[key];
  next?.focus();
}

/**
 * Asks before something is gone. Open it with `ref.current.showModal()`. The browser holds the focus in it, closes it
 * on Escape and gives the focus back.
 */
export function Dialog({
  ref,
  title,
  text,
  no = "Keep it",
  yes,
  busyText,
  icon = "delete",
  onYes,
  children,
}: {
  ref: React.RefObject<HTMLDialogElement | null>;
  /** What happens: "Delete this video?" */
  title: string;
  /** What is lost, in one line. */
  text: string;
  /** The button that changes nothing, where "Keep it" does not fit, as for a person. */
  no?: string;
  /** What the other button does: "Delete video". */
  yes: string;
  /** In the button, until it is done: "Deleting…" */
  busyText: string;
  icon?: IconName;
  /** It stays open when this fails, and says so. An answer with `error` says it in its own words. */
  onYes(fields?: FormData): Promise<object | void>;
  /** Fields to fill in first, such as a password. Enter in one of them says yes. */
  children?: React.ReactNode;
}) {
  const id = useId();
  const form = useRef<HTMLFormElement>(null);
  const { busy, problem, run, clear } = useAction();
  const [done, setDone] = useState(false);

  // Only once the page shows it too. Where that is another page, the question stays until it is there.
  useEffect(() => {
    if (done && !busy) ref.current?.close();
  }, [ref, done, busy]);

  // Gone with what it was about, for example the last one of a list.
  useEffect(() => {
    const dialog = ref.current;
    return () => {
      if (dialog?.open && document.activeElement === document.body) document.querySelector<HTMLElement>("main a, main button")?.focus();
    };
  }, [ref]);

  const confirm = () =>
    run(async () => {
      const answer = await onYes(form.current ? new FormData(form.current) : undefined);
      setDone(!(answer && "error" in answer));
      return answer;
    });

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}title`}
      aria-describedby={`${id}text`}
      className={css.dialog}
      onCancel={(event) => busy && event.preventDefault()}
      // Beside it. Not the second press of a double click on what opened it.
      onClick={(event) => event.target === event.currentTarget && event.detail < 2 && !busy && ref.current?.close()}
      onClose={(event) => {
        setDone(false);
        clear();
        form.current?.reset();
        // What opened it may be gone now. Then the focus goes to what is around it.
        if (document.activeElement === document.body) event.currentTarget.parentElement?.querySelector<HTMLElement>("a, button")?.focus();
      }}
    >
      <div>
        <span className={css.icon}>
          <Icon name={icon} className="size-5.5" />
        </span>
        <h2 id={`${id}title`}>{title}</h2>
        <p id={`${id}text`}>{text}</p>
        {children && (
          <form
            ref={form}
            method="post"
            onSubmit={(event) => {
              event.preventDefault();
              if (!busy) confirm();
            }}
          >
            {children}
          </form>
        )}
        {problem && <p role="alert">{problem}</p>}
        <div className={css.buttons} onKeyDown={onKeyDown}>
          {/* First, so that Enter keeps it. */}
          <button type="button" disabled={busy} onClick={() => ref.current?.close()}>
            {no}
          </button>
          <button type="button" disabled={busy} onClick={confirm}>
            {busy ? busyText : yes}
          </button>
        </div>
      </div>
    </dialog>
  );
}
