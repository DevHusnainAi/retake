import Link from "next/link";
import { LocalTime } from "@/app/local-time";
import { CopyLink } from "@/app/r/[token]/copy-link";
import type { Bug } from "@/lib/library-rules";
import { setOpened } from "@/lib/opened";
import { formatTime } from "@/lib/steps";
import styles from "./library.module.css";
import { Take } from "./take";

/** A video: its picture, its name, and who made it when. A mouse on it brings "Copy link". */
export function BugCard({ bug }: { bug: Bug }) {
  return (
    <article className={styles.bug}>
      <Link href={`/report/${bug.id}`} onNavigate={() => setOpened(bug)}>
        <Take before={bug.before} after={bug.after} time={formatTime(bug.duration)} />
        <h3 className="line-clamp-2 wrap-anywhere">{bug.title}</h3>
      </Link>
      <p>
        {bug.madeBy && <span className="truncate">{bug.madeBy}</span>}
        <LocalTime ms={bug.createdAt} dateOnly />
        {bug.replies > 0 && <span>{bug.replies === 1 ? "1 reply" : `${bug.replies} replies`}</span>}
        {bug.need && <b>{bug.need === "retake" ? "Record it again" : "Check the new one"}</b>}
      </p>
      {bug.link && (
        <div className={styles.copy}>
          <CopyLink token={bug.link} look="card" />
        </div>
      )}
    </article>
  );
}
