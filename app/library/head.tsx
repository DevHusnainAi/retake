import Link from "next/link";
import { Icon } from "@/app/icons";
import shell from "@/app/light/shell.module.css";
import styles from "./head.module.css";
import type { Place } from "./space-menu";

/** "Good afternoon, Maya." in the sky, and below it how many videos there are and what to do with them. */
export function Head({
  name,
  says,
  place,
  search,
  onSearch,
  workspaceId,
}: {
  /** Their whole name. */
  name?: string;
  /** What the list shows, in a few words. Empty while that is on its way. */
  says: string;
  /** The open workspace. */
  place?: Place | null;
  search: string;
  /** Missing when there is nothing to look through yet. */
  onSearch?(search: string): void;
  workspaceId: string | null;
}) {
  const first = name?.trim().split(/\s+/)[0];
  const people = place && (place.members === 1 ? "1 person" : `${place.members} people`);
  return (
    <div className="contents">
      <h1 className={shell.line}>
        {/* The server does not know which: lib/sky.ts sets it, and the CSS shows that one. */}
        Good {["morning", "afternoon", "evening"].map((day) => <span key={day} data-day={day} className={styles.day}>{day}</span>)}
        {first ? <>, <span dir="auto" className={styles.name}>{first}.</span></> : "."}
      </h1>
      <div className={`${shell.on} ${styles.row}`}>
        <p role="status" className={styles.says}>
          {says}
        </p>
        {place && (
          <Link href="/workspace" aria-label={`${people} in ${place.name}. Members and invite`} className={styles.people}>
            <Icon name="people" className="size-4.5" />
            {people}
          </Link>
        )}
        {onSearch && (
          <div className={styles.tools}>
            <label className={styles.find}>
              <Icon name="search" className="size-4.5" />
              <input
                type="search"
                aria-label="Search videos and steps"
                placeholder="Search videos"
                value={search}
                onChange={(event) => onSearch(event.target.value)}
              />
            </label>
            <RecordLink workspaceId={workspaceId} className={styles.record} />
          </div>
        )}
      </div>
    </div>
  );
}

/** Without a workspace the video goes to their own. */
export const recordAt = (workspaceId: string | null) => (workspaceId ? `/record?workspace=${workspaceId}` : "/record");

export const RecordLink = ({ workspaceId, className }: { workspaceId: string | null; className: string }) => (
  <Link href={recordAt(workspaceId)} className={className}>
    <i aria-hidden="true" />
    Record a video
  </Link>
);
