import Link from "next/link";
import { Icon } from "@/app/icons";
import { Grows } from "@/app/light/grows";
import { LocalTime } from "@/app/local-time";
import { CopyLink } from "@/app/r/[token]/copy-link";
import type { Bug } from "@/lib/library-rules";
import { setOpened } from "@/lib/opened";
import { formatTime } from "@/lib/steps";
import { watchedBy } from "@/lib/watch-words";
import styles from "./card.module.css";
import { Faces } from "./faces";
import { Take } from "./take";

/** A video: its picture, its name, who made it when, who commented, and the next step when there is one. */
export function BugCard({ bug, hasNews }: { bug: Bug; /** Someone commented since they last looked. */ hasNews: boolean }) {
  const open = { href: `/report/${bug.id}`, onNavigate: () => setOpened(bug) };
  return (
    <article className={styles.card}>
      <Link {...open}>
        <Grows id={bug.id}>
          <Take before={bug.before} after={bug.after} time={formatTime(bug.duration)} />
        </Grows>
        {hasNews && <span className={styles.news}>New comment</span>}
        <h3 className="line-clamp-2 wrap-anywhere">{bug.title}</h3>
      </Link>
      <p className={styles.made}>
        {bug.madeBy && <span className="truncate">{bug.madeBy}</span>}
        <LocalTime ms={bug.createdAt} dateOnly />
        {bug.watched > 0 && <span>{watchedBy(bug.watched)}</span>}
      </p>
      {(bug.people.length > 0 || bug.need) && (
        <div className={styles.foot}>
          {bug.people.length > 0 && <Faces people={bug.people} />}
          {bug.need && (
            <Link {...open} className={styles.next}>
              {bug.need === "retake" ? "Record it again" : "Is this one better?"}
              <Icon name="go" className="size-3.5" />
            </Link>
          )}
        </div>
      )}
      {bug.link && (
        <div className={styles.copy}>
          <CopyLink token={bug.link} look="card" />
        </div>
      )}
    </article>
  );
}
