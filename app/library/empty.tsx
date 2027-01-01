import Link from "next/link";
import { Icon, type IconName } from "@/app/icons";
import type { View } from "@/lib/library-rules";
import card from "./card.module.css";
import styles from "./empty.module.css";
import head from "./head.module.css";
import { RecordLink, recordAt } from "./head";
import { VIEW_TEXT } from "./tabs";

const NOTHING: Record<View, { icon: IconName; title: string; text: string }> = {
  all: { icon: "videos", title: "Nothing here.", text: "" }, // never alone: see First
  retaken: { icon: "pair", title: "No before and after yet.", text: "Open a video and record it again. Both are then here, next to each other." },
  "needs-you": { icon: "check", title: "You are all caught up.", text: "A video comes here when there is a new one to check, or when it is time to record again." },
  drafts: { icon: "recorded", title: "No drafts.", text: "A recording that you stop and do not share waits here. Only you can see it." },
};

/** Why there is nothing in this tab, or nothing with these words. */
export function Empty({ view, search, onClear }: { view: View; /** What they looked for. */ search?: string; onClear(): void }) {
  const { icon, title, text } = NOTHING[view];
  return (
    <div className={styles.none}>
      <span aria-hidden="true">
        <Icon name={search ? "search" : icon} className="size-7" />
      </span>
      <h2>{search ? <>Nothing with “{search}”.</> : title}</h2>
      <p>
        {!search
          ? text
          : view === "drafts"
            ? "The search looks at the names of your drafts."
            : `The search looks at the names of videos and steps${view === "all" ? "" : ` in “${VIEW_TEXT[view]}”`}.`}
      </p>
      {search && (
        <button type="button" onClick={onClear}>
          Clear the search
        </button>
      )}
    </div>
  );
}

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

/** In the place of the next card, so that one or two videos do not look lost. */
export const Another = ({ workspaceId }: { workspaceId: string | null }) => (
  <Link href={recordAt(workspaceId)} className={card.another}>
    <Icon name="recorded" className="size-5" />
    Record another one
  </Link>
);
