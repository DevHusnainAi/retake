import Link from "next/link";
import type { View } from "@/lib/library-rules";
import styles from "./library.module.css";
import { VIEW_TEXT } from "./nav";

/** Why there is nothing on the screen. The headline above it has said that there is nothing. */
export function Empty({ view, searching }: { view: View; searching: boolean }) {
  const [title, text] = searching
    ? [
        "Try another word.",
        view === "drafts"
          ? "The search looks at the names of your drafts."
          : `The search looks at the names of videos and steps${view === "all" ? "" : ` in “${VIEW_TEXT[view]}”`}.`,
      ]
    : ["Nothing here right now.", "Videos move here by themselves."];
  return (
    <div className={`${styles.none} ${styles.in}`}>
      <p>{title}</p>
      {text}
    </div>
  );
}

/** For someone who has no videos here yet: the morning sky of the home page, with one thing to do. */
export const First = ({ workspaceId }: { workspaceId: string | null }) => (
  <div className={`${styles.first} ${styles.in}`}>
    <p>Say it once.</p>
    <span>Record your screen and yourself, then send one link.</span>
    <Link href={workspaceId ? `/record?workspace=${workspaceId}` : "/record"} className="btn btn-secondary btn-big">
      <i /> Start recording
    </Link>
  </div>
);
