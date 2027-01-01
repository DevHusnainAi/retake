import { Icon } from "@/app/icons";
import type { View } from "@/lib/library-rules";
import styles from "./empty.module.css";
import head from "./head.module.css";
import { RecordLink } from "./head";
import { VIEW_TEXT } from "./tabs";

/** Nothing has these words. */
export const NotFound = ({ view, search, onClear }: { view: View; search: string; onClear(): void }) => (
  <div className={styles.none}>
    <span aria-hidden="true">
      <Icon name="search" className="size-7" />
    </span>
    <h2>Nothing with “{search}”.</h2>
    <p>
      {view === "drafts"
        ? "The search looks at the names of your drafts."
        : `The search looks at the names of videos and steps${view === "all" ? "" : ` in “${VIEW_TEXT[view]}”`}.`}
    </p>
    <button type="button" onClick={onClear}>
      Clear the search
    </button>
  </div>
);

/** For someone who has no videos here yet: what they get, and the one thing to do. */
export const First = ({ workspaceId }: { workspaceId: string | null }) => (
  <div className={styles.first}>
    <div>
      <h2>Say it once.</h2>
      <p>Record your screen and yourself. Send one link, and people comment on the exact second they mean.</p>
      <RecordLink workspaceId={workspaceId} className={`${head.record} ${styles.start}`} />
    </div>
    {/* eslint-disable-next-line @next/next/no-img-element -- one fixed size, already small */}
    <img src="/landing/show.webp" width={1440} height={810} alt="" />
  </div>
);
