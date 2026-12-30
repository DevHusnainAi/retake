import Link from "next/link";
import { useEffect, useRef } from "react";
import type { Filter, View } from "@/lib/library-rules";
import type { Place } from "./frame";
import { goToFilter } from "./use-filter";

export const VIEW_TEXT: Record<View, { label: string; title: string }> = {
  "needs-you": { label: "Needs you", title: "Needs you" },
  waiting: { label: "Waiting", title: "Waiting" },
  fixed: { label: "Fixed", title: "Fixed" },
  all: { label: "All", title: "All bugs" },
  drafts: { label: "Drafts", title: "Drafts" },
};

/** The address of a view in "Mine", or in the workspace. */
function addressOf(view: View, workspaceId: string | null) {
  const query = new URLSearchParams();
  if (workspaceId) query.set("in", workspaceId);
  if (view !== "all") query.set("show", view);
  return query.size > 0 ? `/?${query}` : "/";
}

export function ViewLink({
  view,
  workspaceId,
  ...rest
}: { view: View; workspaceId: string | null } & Omit<React.ComponentProps<typeof Link>, "href">) {
  const href = addressOf(view, workspaceId);
  return (
    <Link
      {...rest}
      href={href}
      prefetch={false}
      onNavigate={(event) => {
        event.preventDefault();
        goToFilter(href);
      }}
    />
  );
}

const ITEM =
  "tap flex min-h-11 min-w-0 items-center gap-2 px-3 text-muted aria-[current]:text-ink";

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
  const views = (Object.keys(VIEW_TEXT) as View[]).filter((view) => view !== "drafts" || hasDrafts);

  // On a phone the row can be wider than the window: show the chosen one, and a bit of the next.
  useEffect(() => {
    const link = row.current!.querySelector("[aria-current]")?.getBoundingClientRect();
    if (!link) return;
    const { left, right } = row.current!.getBoundingClientRect();
    row.current!.scrollLeft += Math.max(0, link.right + 48 - right) || Math.min(0, link.left - 48 - left);
  }, [current, hasDrafts]);

  return (
    <nav
      ref={row}
      aria-label="Filters"
      className="-mx-4 max-md:order-1 flex w-screen gap-1 overflow-x-auto px-4 py-1 [scrollbar-width:none] md:mx-0 md:w-auto md:shrink-0 md:flex-col md:overflow-visible md:p-0"
    >
      {views.map((view) => (
        <ViewLink
          key={view}
          view={view}
          workspaceId={workspaceId}
          aria-current={view === current ? "page" : undefined}
          className={`${ITEM} shrink-0 rounded-xl max-md:px-2.5 font-semibold aria-[current]:bg-raised md:justify-between`}
        >
          {VIEW_TEXT[view].label}
          <span className="min-w-[1ch] font-normal text-muted tabular-nums">{view === "drafts" ? drafts : counts?.[view]}</span>
        </ViewLink>
      ))}
    </nav>
  );
}

/** "Mine" and the workspace. Quieter than the filters: the chosen one has a line and heavier letters. */
export function Places({ workspace, workspaceId }: { workspace?: Place | null; workspaceId: string | null }) {
  const places = [{ id: null, name: "Mine" }, ...(workspace ? [workspace] : [])];
  return (
    <nav
      aria-label="Places"
      className={`ml-auto flex min-w-0 flex-1 justify-end gap-1 ${workspace === undefined ? "max-md:invisible" : ""} md:mt-4 md:ml-0 md:flex-none md:flex-col md:border-t md:border-line md:pt-4`}
    >
      {places.map(({ id, name }) => (
        <Link
          key={name + id}
          href={addressOf("all", id)}
          aria-current={id === workspaceId ? "page" : undefined}
          className={`${ITEM} max-md:px-2 ${id ? "" : "shrink-0"} border-transparent aria-[current]:border-ink aria-[current]:font-semibold max-md:border-b-2 md:border-l-2`}
        >
          <span className="truncate">{name}</span>
        </Link>
      ))}
      {workspace === null && (
        <Link href="/workspace" className={`${ITEM} min-w-11 shrink-0 max-md:justify-center max-md:px-2 md:pl-3.5`}>
          <span aria-hidden="true">+</span>
          <span className="md:hidden max-[22rem]:sr-only">Workspace</span>
          <span className="max-md:hidden">Create a workspace</span>
        </Link>
      )}
    </nav>
  );
}
