import Link from "next/link";
import { LocalTime } from "@/app/local-time";
import { groupOf, type Bug } from "@/lib/library-rules";
import { setOpened } from "@/lib/opened";
import styles from "./library.module.css";
import { Take } from "./take";

/** Why this bug is in its group, in words. */
function wordOf({ need, status }: Bug) {
  if (need) return need === "retake" ? "Record a retake" : "Check the retake";
  return status === "fixed" ? "Fixed" : status === "still_broken" ? "Still broken" : "Waiting for a fix";
}

/** A dot in the color of its group, and always a word. */
export const State = ({ group, children }: { group?: string; children: React.ReactNode }) => (
  <span data-group={group} className={styles.state}>
    {children}
  </span>
);

export const BugState = ({ bug, big = false }: { bug: Bug; big?: boolean }) => (
  // Beside the big buttons the reason would be there twice.
  <State group={groupOf(bug)}>{big && bug.status === "fix_in" ? "The fix is in" : wordOf(bug)}</State>
);

export function BugCard({ bug }: { bug: Bug }) {
  return (
    <Link href={`/report/${bug.id}`} onNavigate={() => setOpened(bug)} className={styles.bug}>
      <Take before={bug.before} after={bug.after} />
      <h3 className="line-clamp-2 wrap-anywhere">{bug.title}</h3>
      <p>
        <BugState bug={bug} />
        <span className="flex min-w-0 gap-1.5">
          {bug.madeBy && (
            <>
              <span className="truncate">{bug.madeBy}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <LocalTime ms={bug.createdAt} dateOnly />
        </span>
      </p>
    </Link>
  );
}
