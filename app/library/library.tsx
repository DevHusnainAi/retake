"use client";

import { useState } from "react";
import { HomeLink } from "@/app/header";
import { RecordLink, UnfinishedList } from "@/app/report-list";
import { lookThrough, type Bug } from "@/lib/library-rules";
import { AccountMenu } from "./account-menu";
import { BugGrid } from "./bug-grid";
import { EmptyFilter, EmptyLibrary, NoMatches } from "./empty";
import { HowItWorks } from "./how-it-works";
import { Filters, FILTER_TEXT, Places } from "./nav";
import { useFilter } from "./use-filter";

export type Place = { id: string; name: string };

/** On a computer the sidebar stands on the left. On a phone its parts lie in the rows of the page. */
export function Library({
  bugs,
  email,
  workspace,
  inWorkspace,
}: {
  bugs: Bug[];
  /** Missing for a guest. */
  email?: string;
  workspace: Place | null;
  /** Whether these are the workspace's bugs, or "Mine". */
  inWorkspace: boolean;
}) {
  const workspaceId = inWorkspace && workspace ? workspace.id : null;
  const filter = useFilter(workspaceId);
  const [search, setSearch] = useState("");
  const { counts, shown } = lookThrough(bugs, filter, search);
  /** At most one row of cards. */
  const isShort = bugs.length <= 3 && filter === "all" && search === "";

  return (
    <div className="flex flex-wrap items-center gap-x-3 px-4 pt-2 pb-8 md:flex-nowrap md:items-start md:gap-0 md:p-0">
      <aside className="contents md:sticky md:top-0 md:flex md:h-svh md:w-60 md:shrink-0 md:flex-col md:overflow-y-auto md:border-r md:border-line md:px-3 md:py-2.5">
        <div className="md:mb-4 md:px-2">
          <HomeLink />
        </div>
        <Filters current={filter} counts={counts} workspaceId={workspaceId} />
        <Places workspace={workspace} workspaceId={workspaceId} />
        <AccountMenu email={email} />
      </aside>
      <div className="contents md:block md:min-w-0 md:flex-1">
        <div className="flex w-full gap-3 py-2 md:justify-between md:border-b md:border-line md:px-6 md:py-2.5">
          <input
            type="search"
            aria-label="Search bugs and steps"
            placeholder="Search bugs and steps"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="field h-11 min-w-0 flex-1 border-line md:max-w-md"
          />
          <RecordLink workspaceId={workspaceId} className="shrink-0" />
        </div>
        <main className="w-full max-md:order-2 pt-3 md:p-6">
          <UnfinishedList />
          <h1 className="mb-5 text-2xl font-bold max-md:sr-only">{FILTER_TEXT[filter].title}</h1>
          {shown.length > 0 ? (
            <BugGrid bugs={shown} grouped={filter === "all"} />
          ) : bugs.length === 0 ? (
            <EmptyLibrary workspaceName={inWorkspace ? workspace?.name : undefined} />
          ) : counts[filter] === 0 ? (
            <EmptyFilter filter={filter} workspaceId={workspaceId} />
          ) : (
            <NoMatches search={search.trim()} filter={filter} onClear={() => setSearch("")} />
          )}
          {isShort && <HowItWorks />}
        </main>
      </div>
    </div>
  );
}
