"use client";

import { startTransition, useOptimistic, useRef, useState } from "react";
import { renameReport } from "@/app/actions";
import { Icon } from "@/app/icons";
import { say } from "@/app/message";
import { MAX_TEXT } from "@/lib/report-rules";
import { isLong } from "../watch";
import css from "./title.module.css";

/** The title for whoever made the video. A press on it makes it a field in the same place. */
export function Title({ reportId, title: saved }: { reportId: string; title: string }) {
  // It shows at once and is saved behind that. If saving fails, React goes back to `saved`.
  const [title, showTitle] = useOptimistic(saved);
  /** What is in the field, or null while there is none. */
  const [text, setText] = useState<string | null>(null);
  /** It was closed with a key, so the focus goes back to where it came from. */
  const byKey = useRef(false);

  function rename(next: string) {
    setText(null);
    if (!next) return say("A title cannot be empty, so the old one stays");
    if (next === title) return;
    startTransition(async () => {
      showTitle(next);
      try {
        const answer = await renameReport(reportId, next);
        if (answer) say(answer.error);
      } catch (error) {
        console.error(error);
        say("The new title was not saved. Try again.");
        startTransition(() => setText(next)); // nothing that was typed is lost
      }
    });
  }

  if (text === null) {
    return (
      <h1 data-long={isLong(title) || undefined}>
        <button
          ref={(button) => {
            if (button && byKey.current) button.focus();
            byKey.current = false;
          }}
          type="button"
          title="Rename"
          className={css.title}
          onClick={() => setText(title)}
        >
          {title}
          <Icon name="rename" className={css.pencil} />
        </button>
      </h1>
    );
  }
  return (
    // A form, so that the page waits with anything that would move it: see live-updates.tsx.
    <form className={css.form} data-long={isLong(text) || undefined} onSubmit={(event) => event.preventDefault()}>
      <textarea
        aria-label="Title"
        autoFocus
        rows={1}
        maxLength={MAX_TEXT}
        enterKeyHint="done"
        value={text}
        onFocus={(event) => event.target.select()}
        onChange={(event) => setText(event.target.value.replace(/\s*\n\s*/g, " "))}
        onKeyDown={(event) => {
          // Enter also chooses a word in Chinese or Japanese.
          if (event.nativeEvent.isComposing || (event.key !== "Enter" && event.key !== "Escape")) return;
          event.preventDefault();
          byKey.current = true;
          if (event.key === "Escape") setText(null);
          else rename(text.trim());
        }}
        // Gone by a key, it is not in the page any more.
        onBlur={() => !byKey.current && rename(text.trim())}
      />
    </form>
  );
}
