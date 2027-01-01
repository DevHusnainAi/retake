"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AccountButton } from "@/app/account-button";
import { DraftList, draftTitle, useDrafts } from "@/app/drafts";
import { Panel, Shell } from "@/app/light/shell";
import { hasWords, headline, lookThrough, type Bug } from "@/lib/library-rules";
import { isNew, markSeen, readSeen } from "@/lib/seen";
import { BugCard } from "./bug-card";
import { First, NotFound } from "./empty";
import { Head } from "./head";
import styles from "./library.module.css";
import { SpaceMenu, type Place } from "./space-menu";
import { fewOf, remember } from "./shape";
import { Tabs } from "./tabs";
import { useView } from "./use-filter";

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
  const [search, setSearch] = useState("");
  const searching = search.trim() !== "";
  const asked = useView(workspaceId);
  const counts = { ...lookThrough(bugs, "all", "").counts, drafts: drafts?.length ?? 0 };
  // An old address, or the last one in it was just dealt with. The drafts are first read.
  const view = counts[asked] === 0 && (asked !== "drafts" || drafts) ? "all" : asked;
  useEffect(() => markSeen(), []);
  useEffect(() => remember({ counts, workspace }));
  const { shown } = lookThrough(bugs, view === "drafts" ? "all" : view, search);
  const shownDrafts = drafts?.filter((draft) => hasWords(draftTitle(draft), search));
  /** Missing until the drafts are read. */
  const amount = view === "drafts" ? shownDrafts?.length : shown.length;
  const isFirst = view === "all" && bugs.length === 0;

  return (
    <Shell
      place={workspace && <SpaceMenu workspace={workspace} workspaceId={workspaceId} />}
      account={<AccountButton user={{ email }} name={name} photo={photo} onSky />}
    >
      <main>
        <Head
          name={name}
          says={amount === undefined ? "" : headline({ view, searching, shown: amount, total: bugs.length })}
          onlyHere={email ? undefined : bugs.length}
          place={workspaceId ? workspace : null}
          search={search}
          onSearch={bugs.length + counts.drafts >= ENOUGH_TO_SEARCH ? setSearch : undefined}
          // The one thing to do is then in the panel.
          withRecord={!isFirst}
          workspaceId={workspaceId}
        />
        <Panel aria-label="Videos" className={styles.panel}>
          <Tabs current={view} counts={counts} workspaceId={workspaceId} />
          {/* Another tab is another list, which fades in as a whole. */}
          <div key={view} className={styles.in}>
            {isFirst ? (
              <First workspaceId={workspaceId} />
            ) : amount === 0 ? (
              <NotFound view={view} search={search.trim()} onClear={() => setSearch("")} />
            ) : view === "drafts" ? (
              shownDrafts && <DraftList drafts={shownDrafts} onDelete={remove} />
            ) : (
              <ul className={styles.grid} data-few={fewOf(bugs.length)}>
                {shown.map((bug) => (
                  <li key={bug.id}>
                    <BugCard bug={bug} hasNews={isNew(bug, name, seen)} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Panel>
      </main>
    </Shell>
  );
}
