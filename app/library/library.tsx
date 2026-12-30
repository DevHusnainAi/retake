"use client";

import { useState } from "react";
import { DraftList, draftTitle, useDrafts } from "@/app/drafts";
import { hasWords, lookThrough, type Bug } from "@/lib/library-rules";
import { BugGrid } from "./bug-grid";
import { EmptyFilter, EmptyLibrary, NoMatches } from "./empty";
import { Frame, type Place } from "./frame";
import { HowItWorks } from "./how-it-works";
import { useView } from "./use-filter";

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
  const { drafts, remove } = useDrafts();
  const asked = useView(workspaceId);
  // Also after the last draft was saved or deleted.
  const view = asked === "drafts" && drafts?.length === 0 ? "all" : asked;
  const filter = view === "drafts" ? "all" : view;
  const [search, setSearch] = useState("");
  const { counts, shown } = lookThrough(bugs, filter, search);
  const isNew = counts.fixed === 0 && view === "all" && search === "";
  const shownDrafts = drafts?.filter((draft) => hasWords(draftTitle(draft), search));
  const noMatches = <NoMatches search={search.trim()} view={view} onClear={() => setSearch("")} />;

  return (
    <Frame
      view={view}
      counts={counts}
      drafts={drafts?.length ?? 0}
      workspace={workspace}
      workspaceId={workspaceId}
      email={email}
      search={search}
      onSearch={setSearch}
    >
      {view === "drafts" && shownDrafts?.length !== 0 ? (
        shownDrafts && <DraftList drafts={shownDrafts} onDelete={remove} />
      ) : view === "drafts" ? (
        noMatches
      ) : shown.length > 0 ? (
        <BugGrid bugs={shown} grouped={filter === "all"} />
      ) : bugs.length === 0 ? (
        <EmptyLibrary workspaceName={inWorkspace ? workspace?.name : undefined} />
      ) : counts[filter] === 0 ? (
        <EmptyFilter filter={filter} workspaceId={workspaceId} />
      ) : (
        noMatches
      )}
      {isNew && <HowItWorks />}
    </Frame>
  );
}
