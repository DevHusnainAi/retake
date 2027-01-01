"use client";

import { useSearchParams } from "next/navigation";
import { AccountButton } from "@/app/account-button";
import { Panel, Shell } from "@/app/light/shell";
import { PER_PAGE, sortOf, viewOf } from "@/lib/library-rules";
import card from "./card.module.css";
import { Head, RecordLink } from "./head";
import head from "./head.module.css";
import styles from "./library.module.css";
import newest from "./newest.module.css";
import { lastShape } from "./shape";
import { SpaceMenu } from "./space-menu";
import { Tabs } from "./tabs";

/** The library before its videos are there, in the same shapes. Nothing in it can be pressed yet. */
export function LibraryLoading({ email, name }: { email?: string; name?: string }) {
  const address = useSearchParams();
  const workspaceId = address.get("in");
  const view = viewOf(address.get("show"));
  const { counts, workspace } = lastShape();
  const hasNewest = view === "all" && sortOf(address.get("sort")) === "newest" && !address.get("q") && !address.get("page");
  return (
    <>
      <p role="status" className="sr-only">
        Loading your videos…
      </p>
      <div inert>
        <Shell
          place={workspace && <SpaceMenu workspace={workspace} workspaceId={workspaceId} />}
          account={
            <>
              <RecordLink workspaceId={workspaceId} className={`${head.record} ${head.inBar}`} />
              <AccountButton user={{ email }} name={name} onSky />
            </>
          }
        >
          <main>
            <Head name={name} says="" />
            <Panel className={styles.panel}>
              {hasNewest && counts.all > 0 && (
                <div className={`${newest.newest} ${styles.ghost}`} style={{ "--i": 0 } as React.CSSProperties}>
                  <div className={newest.picture}>
                    <span className={card.take} data-large />
                  </div>
                  <div>
                    <i />
                    <i />
                  </div>
                </div>
              )}
              <div className={styles.waiting}>
                <Tabs current={view} counts={counts} workspaceId={workspaceId} />
              </div>
              <div className={styles.grid}>
                {Array.from({ length: Math.min(counts.all - (hasNewest ? 1 : 0), PER_PAGE) }, (_, i) => (
                  <div key={i} className={`${card.card} ${styles.ghost}`} style={{ "--i": i } as React.CSSProperties}>
                    <div className={card.take} />
                    <i />
                    <i />
                  </div>
                ))}
              </div>
            </Panel>
          </main>
        </Shell>
      </div>
    </>
  );
}
