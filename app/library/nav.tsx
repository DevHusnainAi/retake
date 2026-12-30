import Link from "next/link";
import { useEffect, useRef } from "react";
import { Icon, type IconName } from "@/app/icons";
import type { Filter, View } from "@/lib/library-rules";
import type { Place } from "./frame";
import { goToFilter } from "./use-filter";

export const VIEW_TEXT: Record<View, { label: string; title: string; icon: IconName }> = {
  "needs-you": { label: "Needs you", title: "Needs you", icon: "needsYou" },
  waiting: { label: "Waiting", title: "Waiting", icon: "waiting" },
  fixed: { label: "Fixed", title: "Fixed", icon: "fixed" },
  all: { label: "All", title: "All bugs", icon: "all" },
  drafts: { label: "Drafts", title: "Drafts", icon: "drafts" },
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
  "tap flex min-h-11 min-w-0 items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-muted md:min-h-9.5";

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
          className={`${ITEM} group shrink-0 max-md:gap-1.5 aria-[current]:bg-[#fff] aria-[current]:text-background`}
        >
          <Icon name={VIEW_TEXT[view].icon} className="size-4.5 max-md:hidden" />
          {VIEW_TEXT[view].label}
          <span className="mono min-w-[1ch] group-aria-[current]:text-background/70 md:ml-auto">{view === "drafts" ? drafts : counts?.[view]}</span>
        </ViewLink>
      ))}
    </nav>
  );
}

/** "Mine" and the workspace. Quieter than the filters. */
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
          className={`${ITEM} ${id ? "" : "shrink-0"} aria-[current]:bg-raised aria-[current]:text-ink`}
        >
          <span className="truncate">{name}</span>
        </Link>
      ))}
      {workspace === null && (
        <Link href="/workspace" className={`${ITEM} min-w-11 shrink-0 max-md:justify-center max-md:px-2`}>
          <Icon name="add" className="size-4.5" />
          <span className="md:hidden max-[22rem]:sr-only">Workspace</span>
          <span className="max-md:hidden">Create a workspace</span>
        </Link>
      )}
    </nav>
  );
}
