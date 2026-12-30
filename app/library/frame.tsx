import Link from "next/link";
import { HomeLink } from "@/app/header";
import { RecordLink } from "@/app/record-link";
import type { Filter, View } from "@/lib/library-rules";
import { AccountMenu } from "./account-menu";
import { Filters, Places, VIEW_TEXT } from "./nav";

export type Place = { id: string; name: string; /** How many people are in it. */ members: number };

/** On a computer the sidebar stands on the left. On a phone its parts lie in the rows of the page. */
export function Frame({
  view,
  counts,
  drafts,
  workspace,
  workspaceId,
  email,
  search,
  onSearch,
  children,
}: {
  view: View;
  /** Missing while the bugs are on their way. */
  counts?: Record<Filter, number>;
  /** How many recordings are not saved yet. */
  drafts: number;
  /** Missing until it is known. */
  workspace?: Place | null;
  /** The open place. Null for "Mine". */
  workspaceId: string | null;
  /** Missing for a guest. */
  email?: string;
  search: string;
  onSearch(search: string): void;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 px-4 pt-2 pb-8 md:flex-nowrap md:items-start md:gap-0 md:p-0">
      <aside className="contents md:sticky md:top-0 md:flex md:h-svh md:w-60 md:shrink-0 md:flex-col md:overflow-y-auto md:border-r md:border-line md:bg-side md:px-3 md:py-2.5">
        <div className="md:mb-4 md:px-2">
          <HomeLink />
        </div>
        <Filters current={view} counts={counts} drafts={drafts} workspaceId={workspaceId} />
        <Places workspace={workspace} workspaceId={workspaceId} />
        <AccountMenu email={email} />
      </aside>
      <div className="contents md:flex md:min-h-svh md:min-w-0 md:flex-1 md:flex-col">
        <div className="flex w-full gap-3 py-2 md:justify-between md:border-b md:border-line md:bg-side md:px-6 md:py-2.5">
          <input
            type="search"
            aria-label="Search bugs and steps"
            placeholder="Search bugs"
            value={search}
            onChange={(event) => onSearch(event.target.value)}
            className="field h-11 min-w-0 flex-1 border-strong md:max-w-md"
          />
          <RecordLink workspaceId={workspaceId} className="shrink-0" />
        </div>
        <main className="w-full max-md:order-2 pt-3 md:flex md:flex-1 md:flex-col md:p-6">
          <h1 className="title mb-1 max-md:sr-only">{VIEW_TEXT[view].title}</h1>
          <p className="mb-4 flex min-h-6 flex-wrap items-baseline gap-x-2 text-muted max-md:text-sm md:mb-5">
            {view === "drafts" ? (
              "Not saved yet, so nobody else can see these."
            ) : workspaceId === null ? (
              "Only you can see this list."
            ) : (
              workspace && (
                <>
                  <Link href="/workspace" className="link -my-2.5 min-w-0 text-ink">
                    <span className="truncate">{workspace.name}</span>
                  </Link>
                  <span>
                    {workspace.members === 1 ? "Only you are in it so far." : `${workspace.members} people can see these bugs.`}
                  </span>
                </>
              )
            )}
          </p>
          {children}
        </main>
      </div>
    </div>
  );
}
