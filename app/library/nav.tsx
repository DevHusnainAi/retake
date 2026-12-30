import Link from "next/link";
import type { Filter } from "@/lib/library-rules";
import type { Place } from "./frame";
import { goToFilter } from "./use-filter";

export const FILTER_TEXT: Record<Filter, { label: string; title: string }> = {
  "needs-you": { label: "Needs you", title: "Needs you" },
  waiting: { label: "Waiting", title: "Waiting" },
  fixed: { label: "Fixed", title: "Fixed" },
  all: { label: "All", title: "All bugs" },
};

/** The address of a filter in "Mine", or in the workspace. */
function addressOf(filter: Filter, workspaceId: string | null) {
  const query = new URLSearchParams();
  if (workspaceId) query.set("in", workspaceId);
  if (filter !== "all") query.set("show", filter);
  return query.size > 0 ? `/?${query}` : "/";
}

export function FilterLink({
  filter,
  workspaceId,
  ...rest
}: { filter: Filter; workspaceId: string | null } & Omit<React.ComponentProps<typeof Link>, "href">) {
  const href = addressOf(filter, workspaceId);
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

/** On a small phone the row of filters is wider than the window. */
const showLink = (link: HTMLAnchorElement | null) => link?.scrollIntoView({ block: "nearest", inline: "nearest" });

export function Filters({
  current,
  counts,
  workspaceId,
}: {
  current: Filter;
  /** Missing while the bugs are on their way. */
  counts?: Record<Filter, number>;
  workspaceId: string | null;
}) {
  return (
    <nav
      aria-label="Filters"
      className="-mx-4 max-md:order-1 flex w-screen gap-1 overflow-x-auto scroll-px-4 px-4 py-1 [scrollbar-width:none] md:mx-0 md:w-auto md:shrink-0 md:flex-col md:overflow-visible md:p-0"
    >
      {(Object.keys(FILTER_TEXT) as Filter[]).map((filter) => (
        <FilterLink
          key={filter}
          filter={filter}
          workspaceId={workspaceId}
          aria-current={filter === current ? "page" : undefined}
          ref={filter === current ? showLink : undefined}
          className={`${ITEM} shrink-0 rounded-xl max-md:px-2.5 font-semibold aria-[current]:bg-raised md:justify-between`}
        >
          {FILTER_TEXT[filter].label}
          <span className="min-w-[1ch] font-normal text-muted tabular-nums">{counts?.[filter]}</span>
        </FilterLink>
      ))}
    </nav>
  );
}

/** "Mine" and the workspace. Quieter than the filters: the chosen one has a line and heavier letters. */
export function Places({ workspace, workspaceId }: { workspace: Place | null; workspaceId: string | null }) {
  const places = [{ id: null, name: "Mine" }, ...(workspace ? [workspace] : [])];
  return (
    <nav
      aria-label="Places"
      className="ml-auto flex min-w-0 flex-1 justify-end gap-1 md:mt-4 md:ml-0 md:flex-none md:flex-col md:border-t md:border-line md:pt-4"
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
    </nav>
  );
}
