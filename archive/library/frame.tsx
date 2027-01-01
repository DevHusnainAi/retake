import Link from "next/link";
import { Icon } from "@/app/icons";
import { Logo } from "@/app/marks";
import { RecordLink } from "@/app/record-link";
import type { Filter, View } from "@/lib/library-rules";
import styles from "./library.module.css";
import { Filters } from "./nav";
import { SpaceMenu } from "./space-menu";
import { Me } from "./me";

export type Place = { id: string; name: string; /** How many people are in it. */ members: number };

/** On a computer the sidebar stands on the left. On a phone its parts are the top of the page. */
export function Frame({
  view,
  title,
  counts,
  drafts,
  workspace,
  workspaceId,
  email,
  name,
  search,
  onSearch,
  children,
}: {
  view: View;
  /** Missing while the bugs are on their way, as are the counts. */
  title?: string;
  counts?: Record<Filter, number>;
  /** How many recordings are not saved yet. */
  drafts: number;
  /** Missing until it is known. */
  workspace?: Place | null;
  /** The open place. Null for "Mine". */
  workspaceId: string | null;
  /** Missing for a guest. */
  email?: string;
  /** What to call them. Missing until it is known. */
  name?: string;
  search: string;
  onSearch(search: string): void;
  children: React.ReactNode;
}) {
  return (
    <div className={styles.app}>
      <aside className={styles.side}>
        <Link href="/" className={styles.logo}>
          <Logo />
          Retake
        </Link>
        <SpaceMenu workspace={workspace} workspaceId={workspaceId} />
        <Filters current={view} counts={counts} drafts={drafts} workspaceId={workspaceId} />
        <Me email={email} name={name} />
      </aside>
      <main className={styles.main}>
        <div className={styles.head}>
          <div className={styles.headline}>
            {title ? <h1 aria-live="polite">{title}</h1> : <span className={styles.titleGhost} />}
            {workspaceId && workspace && (
              <Link
                href="/workspace"
                aria-label={`${workspace.members === 1 ? "1 person" : `${workspace.members} people`} in ${workspace.name}. Members and invite`}
                className="btn btn-secondary min-h-9 px-3 text-sm max-md:-my-0.5 max-md:min-h-11"
              >
                <Icon name="person" className="size-4" />
                <span>
                  {workspace.members}
                  {/* On a phone the headline needs the room. */}
                  <span className="max-md:hidden">{workspace.members === 1 ? " person" : " people"}</span>
                </span>
              </Link>
            )}
          </div>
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
          <RecordLink workspaceId={workspaceId} />
        </div>
        {children}
      </main>
    </div>
  );
}
