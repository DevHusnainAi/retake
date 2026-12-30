import type { View } from "@/lib/library-rules";
import styles from "./library.module.css";
import { VIEW_TEXT } from "./nav";

/** Why there is nothing on the screen. The headline above it has said that there is nothing. */
export function Empty({ view, searching, isNew }: { view: View; searching: boolean; /** Without any bugs. */ isNew: boolean }) {
  const [title, text] = searching
    ? [
        "Try another word.",
        view === "drafts"
          ? "The search looks at the names of your drafts."
          : `The search looks at the names of bugs and steps${view === "all" ? "" : ` in “${VIEW_TEXT[view]}”`}.`,
      ]
    : isNew
      ? ["Nothing here yet.", "Record a bug, mark the steps, then send one link."]
      : ["Nothing here right now.", "Bugs move here by themselves."];
  return (
    <div className={`${styles.none} ${styles.in}`}>
      <p>{title}</p>
      {text}
    </div>
  );
}
