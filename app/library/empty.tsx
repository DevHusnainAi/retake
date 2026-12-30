import type { Filter } from "@/lib/library-rules";
import { FILTER_TEXT, FilterLink } from "./nav";

function Empty({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div role="status" className="grid justify-items-center px-4 py-16 text-center md:py-28">
      <h2 className="max-w-full text-xl font-bold wrap-anywhere">{title}</h2>
      <p className="mt-2 max-w-sm text-balance text-muted">{children}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function EmptyLibrary({ workspaceName }: { workspaceName?: string }) {
  return (
    <div role="status" className="grid items-center gap-x-4 gap-y-6 lg:grid-cols-3">
      <div aria-hidden="true" className="grid grid-cols-2 gap-3 text-sm text-muted lg:col-span-2 lg:gap-4">
        <div className="frame aspect-video p-3 md:p-4">Before</div>
        <div className="frame after flex aspect-video items-start gap-2 p-3 md:p-4">
          <span className="mt-1.5 size-2 rounded-full bg-accent" />
          After
        </div>
      </div>
      <div className="lg:pl-4">
        <h2 className="text-xl font-bold wrap-anywhere">
          {workspaceName ? `No bugs in ${workspaceName} yet` : "No bugs yet"}
        </h2>
        <p className="mt-2 max-w-sm text-pretty text-muted">
          {workspaceName
            ? "Record one here and everyone in the workspace can see it."
            : "Record one and it shows up here, with the bug on the left and the fix on the right."}
        </p>
      </div>
    </div>
  );
}

const NOTHING: Record<Exclude<Filter, "all">, [title: string, text: string]> = {
  "needs-you": [
    "Nothing needs you",
    "A bug shows up here when someone says it is fixed, or when its retake has no result yet.",
  ],
  waiting: ["Nothing is waiting", "Every bug here is fixed or needs you."],
  fixed: ["Nothing is fixed yet", "Record a retake after the fix and press Fixed."],
};

export function EmptyFilter({ filter, workspaceId }: { filter: Filter; workspaceId: string | null }) {
  if (filter === "all") return null; // then the library is empty
  const [title, text] = NOTHING[filter];
  return (
    <Empty
      title={title}
      action={
        <FilterLink filter="all" workspaceId={workspaceId} className="btn btn-secondary">
          Show all bugs
        </FilterLink>
      }
    >
      {text}
    </Empty>
  );
}

export function NoMatches({ search, filter, onClear }: { search: string; filter: Filter; onClear(): void }) {
  return (
    <Empty
      title={`No matches for “${search}”`}
      action={
        <button type="button" className="btn btn-secondary" onClick={onClear}>
          Clear the search
        </button>
      }
    >
      The search looks at the names of bugs and steps
      {filter === "all" ? "." : ` in “${FILTER_TEXT[filter].label}”.`}
    </Empty>
  );
}
