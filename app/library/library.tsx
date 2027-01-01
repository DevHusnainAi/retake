"use client";

import { useEffect, useSyncExternalStore } from "react";
import { AccountButton } from "@/app/account-button";
import { DraftList, draftTitle, useDrafts } from "@/app/drafts";
import { Panel, Shell } from "@/app/light/shell";
import { addressOf, hasWords, headline, lookThrough, pageOf, sortOf, viewOf, type Bug, type Sort } from "@/lib/library-rules";
import { isNew, markSeen, readSeen } from "@/lib/seen";
import { BugCard } from "./bug-card";
import { First, NotFound } from "./empty";
import { Head, RecordLink } from "./head";
import head from "./head.module.css";
import styles from "./library.module.css";
import { SpaceMenu, type Place } from "./space-menu";
import { Newest } from "./newest";
import { Pages } from "./pages";
import { remember } from "./shape";
import { Tabs } from "./tabs";
import { Tools } from "./tools";
import { goToFilter, useQuery } from "./use-filter";

/** With fewer videos everything is on the screen anyway. */
const ENOUGH_TO_SEARCH = 7;

export function Library({
  bugs,
  email,
  name,
  photo,
  workspace,
  inWorkspace,
}: {
  bugs: Bug[];
  /** Missing for a guest. */
  email?: string;
  /** The one they chose, if they did. */
  name?: string;
  photo?: string | null;
  workspace: Place | null;
  /** Whether these are the workspace's videos, or their own. */
  inWorkspace: boolean;
}) {
  const workspaceId = inWorkspace && workspace ? workspace.id : null;
  const { drafts, remove } = useDrafts();
  const seen = useSyncExternalStore(() => () => {}, readSeen, () => "{}");
  const query = useQuery(workspaceId);
  const search = query.get("q") ?? "";
  const searching = search.trim() !== "";
  const sort = sortOf(query.get("sort"));
  const asked = viewOf(query.get("show"));
  const counts = { ...lookThrough(bugs, "all", "").counts, drafts: drafts?.length ?? 0 };
  // An old address, or the last one in it was just dealt with. The drafts are first read.
  const view = counts[asked] === 0 && (asked !== "drafts" || drafts) ? "all" : asked;
  useEffect(() => markSeen(), []);
  useEffect(() => remember({ counts, workspace }));
  const { shown } = lookThrough(bugs, view === "drafts" ? "all" : view, search, sort);
  // The newest is shown large above the others, and not again among them.
  const hasNewest = view === "all" && sort === "newest" && !searching;
  const { page, pages, items } = pageOf(hasNewest ? shown.slice(1) : shown, query.get("page"));
  const go = (next: { sort?: Sort; search?: string; page?: number }, replace?: boolean) =>
    goToFilter(addressOf(view, workspaceId, { sort, search, ...next }), replace);
  const shownDrafts = drafts?.filter((draft) => hasWords(draftTitle(draft), search));
  /** Missing until the drafts are read. */
  const amount = view === "drafts" ? shownDrafts?.length : shown.length;
  const isFirst = view === "all" && bugs.length === 0;

  return (
    <Shell
      place={workspace && <SpaceMenu workspace={workspace} workspaceId={workspaceId} />}
      account={
        <>
          {/* Someone with nothing yet has the one large button in the panel. */}
          {!isFirst && <RecordLink workspaceId={workspaceId} className={`${head.record} ${head.inBar}`} />}
          <AccountButton user={{ email }} name={name} photo={photo} onSky />
        </>
      }
    >
      <main>
        <Head
          name={name}
          says={amount === undefined ? "" : headline({ view, searching, shown: amount, total: bugs.length })}
          onlyHere={email ? undefined : bugs.length}
          place={workspaceId ? workspace : null}
        />
        <Panel aria-label="Videos" className={styles.panel}>
          {hasNewest && page === 1 && bugs.length > 0 && <Newest bug={shown[0]} me={name} />}
          <div className={styles.bar}>
            <Tabs current={view} counts={counts} workspaceId={workspaceId} sort={sort} search={search} />
            {bugs.length + counts.drafts >= ENOUGH_TO_SEARCH && (
              <Tools search={search} onSearch={(search) => go({ search }, true)} sort={sort} onSort={(sort) => go({ sort })} />
            )}
          </div>
          {/* Another tab is another list, which fades in as a whole. */}
          <div key={view} className={styles.in}>
            {isFirst ? (
              <First workspaceId={workspaceId} />
            ) : amount === 0 ? (
              <NotFound search={search.trim()} onClear={() => go({ search: "" })} />
            ) : view === "drafts" ? (
              shownDrafts && <DraftList drafts={shownDrafts} onDelete={remove} />
            ) : (
              <ul className={styles.grid}>
                {items.map((bug) => (
                  <li key={bug.id}>
                    <BugCard bug={bug} hasNews={isNew(bug, name, seen)} />
                  </li>
                ))}
              </ul>
            )}
          </div>
          {view !== "drafts" && <Pages page={page} pages={pages} onPage={(page) => go({ page })} />}
        </Panel>
      </main>
    </Shell>
  );
}
