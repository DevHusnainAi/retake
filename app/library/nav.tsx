import Link from "next/link";
import { useEffect, useRef } from "react";
import type { Filter, View } from "@/lib/library-rules";
import styles from "./library.module.css";
import { goToFilter } from "./use-filter";

export const VIEW_TEXT: Record<View, string> = {
  all: "All videos",
  "needs-you": "Needs you",
  retaken: "Before and after",
  drafts: "Drafts",
};

/** The address of a view in "Mine", or in the workspace. */
export function addressOf(view: View, workspaceId: string | null) {
  const query = new URLSearchParams();
  if (workspaceId) query.set("in", workspaceId);
  if (view !== "all") query.set("show", view);
  return query.size > 0 ? `/?${query}` : "/";
}

export function Filters({
  current,
  counts,
  drafts,
  workspaceId,
}: {
  current: View;
  /** Missing while the bugs are on their way. */
  counts?: Record<Filter, number>;
  /** How many recordings are not saved yet. */
  drafts: number;
  workspaceId: string | null;
}) {
  const row = useRef<HTMLElement>(null);
  const hasDrafts = drafts > 0;
  // One that would be empty is only there while it is open.
  const views = (Object.keys(VIEW_TEXT) as View[]).filter(
    (view) => view === "all" || view === current || (view === "drafts" ? hasDrafts : counts?.[view]),
  );

  // On a phone the row can be wider than the window: show the chosen one, and a bit of the next.
  useEffect(() => {
    const link = row.current!.querySelector("[aria-current]")?.getBoundingClientRect();
    if (!link) return;
    const { left, right } = row.current!.getBoundingClientRect();
    row.current!.scrollLeft += Math.max(0, link.right + 48 - right) || Math.min(0, link.left - 48 - left);
  }, [current, hasDrafts]);

  return (
    <nav ref={row} aria-label="Filters" className={styles.nav}>
      {views.map((view) => {
        const href = addressOf(view, workspaceId);
        return (
          <Link
            key={view}
            href={href}
            prefetch={false}
            aria-current={view === current ? "page" : undefined}
            onNavigate={(event) => {
              event.preventDefault();
              goToFilter(href);
            }}
          >
            <span data-group={view} className={styles.dot} />
            {VIEW_TEXT[view]}
            <span className="mono">{(view === "drafts" ? drafts : counts?.[view]) || ""}</span>
          </Link>
        );
      })}
    </nav>
  );
}
