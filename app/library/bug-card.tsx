import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/app/icons";
import { Grows } from "@/app/light/grows";
import { LocalTime } from "@/app/local-time";
import { CopyLink } from "@/app/r/[token]/copy-link";
import type { Bug } from "@/lib/library-rules";
import { setOpened } from "@/lib/opened";
import { formatTime } from "@/lib/steps";
import styles from "./card.module.css";
import { CardMenu } from "./card-menu";
import { Faces } from "./faces";
import { Rename } from "./rename";
import { Take } from "./take";

/** A video: its picture, its name, who made it when, who commented, and the next step when there is one. */
export function BugCard({ bug, hasNews }: { bug: Bug; /** Someone commented since they last looked. */ hasNews: boolean }) {
  const open = { href: `/report/${bug.id}`, onNavigate: () => setOpened(bug) };
  const [renaming, setRenaming] = useState(false);
  return (
    <article className={styles.card}>
      <Link {...open}>
        <Grows id={bug.id}>
          <Take before={bug.before} after={bug.after} time={formatTime(bug.duration)} />
        </Grows>
        {(hasNews || bug.need) && (
          <span className={styles.news} data-top={!bug.after || undefined}>
            {hasNews ? "New comment" : "Needs you"}
          </span>
        )}
        {!renaming && <h3 className="line-clamp-2 wrap-anywhere">{bug.title}</h3>}
      </Link>
      {renaming && <Rename reportId={bug.id} title={bug.title} onDone={() => setRenaming(false)} />}
      {bug.people.length > 0 && (
        <div className={styles.who}>
          <Faces people={bug.people} />
        </div>
      )}
      <p className={styles.made}>
        {bug.madeBy && <span className="truncate">{bug.madeBy}</span>}
        <LocalTime ms={bug.createdAt} dateOnly />
        {bug.watched > 0 && <span>{bug.watched} watched</span>}
        {bug.comments > 0 && (
          <span className={styles.count}>
            <Icon name="comment" className="size-3.5" />
            {bug.comments}
            <span className="sr-only">{bug.comments === 1 ? " comment" : " comments"}</span>
          </span>
        )}
      </p>
      <div className={styles.copy} data-after={bug.after ? "" : undefined}>
        {bug.link && <CopyLink token={bug.link} look="quiet" />}
        <CardMenu bug={bug} onOpen={() => setOpened(bug)} onRename={() => setRenaming(true)} />
      </div>
    </article>
  );
}
