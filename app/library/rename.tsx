import { startTransition, useState } from "react";
import { renameReport } from "@/app/actions";
import { say } from "@/app/message";
import { MAX_TEXT } from "@/lib/report-rules";
import styles from "./card.module.css";

/** The title of a card as a field. Enter or leaving it saves, Escape keeps the old one. */
export function Rename({ reportId, title, onDone }: { reportId: string; title: string; onDone(): void }) {
  const [text, setText] = useState(title);

  function save() {
    onDone();
    const next = text.trim();
    if (!next || next === title) return;
    startTransition(async () => {
      try {
        const answer = await renameReport(reportId, next);
        if (answer) say(answer.error);
      } catch (error) {
        console.error(error);
        say("The new title was not saved. Try again.");
      }
    });
  }

  return (
    <form
      className={styles.rename}
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <input
        aria-label="Title"
        autoFocus
        maxLength={MAX_TEXT}
        value={text}
        onFocus={(event) => event.target.select()}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => event.key === "Escape" && onDone()}
        onBlur={save}
      />
    </form>
  );
}
