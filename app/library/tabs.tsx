import Link from "next/link";
import { useLayoutEffect, useRef } from "react";
import type { View } from "@/lib/library-rules";
import styles from "./tabs.module.css";
import { goToFilter } from "./use-filter";

export const VIEW_TEXT: Record<View, string> = {
  all: "All videos",
  retaken: "Before and after",
  "needs-you": "Needs you",
  drafts: "Drafts",
};
const VIEWS = Object.keys(VIEW_TEXT) as View[];

/** The address of a view in "My videos", or in the workspace. */
export function addressOf(view: View, workspaceId: string | null) {
  const query = new URLSearchParams();
  if (workspaceId) query.set("in", workspaceId);
  if (view !== "all") query.set("show", view);
  return query.size > 0 ? `/?${query}` : "/";
}

/** Only the ones with something in them, and none when that is one, or when there is one video to choose from.
 * With a draft they are always there: it is the way to a recording that is not shared yet. */
export function Tabs({
  current,
  counts,
  workspaceId,
}: {
  current: View;
  counts: Record<View, number>;
  workspaceId: string | null;
}) {
  const row = useRef<HTMLElement>(null);
  const last = useRef<{ view: View; left: number; width: number }>(null);
  const hasDrafts = counts.drafts > 0;
  const views = VIEWS.filter((view) => counts[view] > 0 || view === current);

  useLayoutEffect(() => {
    const tab = row.current?.querySelector<HTMLElement>("[aria-current]");
    if (!tab) return;
    // On a phone the row is wider than the window: show the chosen one, and a bit of its neighbors.
    const { offsetLeft: left, offsetWidth: width } = tab;
    const from = last.current;
    const isNew = from !== null && from.view !== current;
    row.current!.scrollTo({ left: left - (row.current!.clientWidth - width) / 2, behavior: isNew ? "smooth" : "instant" });
    // Its background comes from the tab that was open before.
    last.current = { view: current, left, width };
    if (!isNew || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    tab.querySelector("i")!.animate(
      { transform: [`translateX(${from.left - left}px) scaleX(${from.width / width})`, "none"] },
      { duration: 240, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)" },
    );
  }, [current, hasDrafts]); // with drafts, their tab has another place on a phone

  if (views.length < 2 || (counts.all < 2 && !hasDrafts)) return null;
  return (
    <nav ref={row} aria-label="Filters" className={styles.tabs}>
      {views.map((view) => {
        const href = addressOf(view, workspaceId);
        return (
          <Link
            key={view}
            href={href}
            prefetch={false}
            aria-current={view === current ? "page" : undefined}
            data-view={view}
            onNavigate={(event) => {
              event.preventDefault();
              goToFilter(href);
            }}
          >
            {view === current && <i />}
            {VIEW_TEXT[view]} <span>{counts[view]}</span>
          </Link>
        );
      })}
    </nav>
  );
}
