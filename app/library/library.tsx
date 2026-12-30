"use client";

import { useState } from "react";
import { UnfinishedList } from "@/app/report-list";
import { lookThrough, type Bug } from "@/lib/library-rules";
import { BugGrid } from "./bug-grid";
import { EmptyFilter, EmptyLibrary, NoMatches } from "./empty";
import { Frame, type Place } from "./frame";
import { HowItWorks } from "./how-it-works";
import { useFilter } from "./use-filter";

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
    <Frame
      filter={filter}
      counts={counts}
      workspace={workspace}
      workspaceId={workspaceId}
      email={email}
      search={search}
      onSearch={setSearch}
    >
      <UnfinishedList />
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
    </Frame>
  );
}
