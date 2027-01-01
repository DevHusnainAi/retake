"use client";

import { useSearchParams } from "next/navigation";
import { AccountButton } from "@/app/account-button";
import { Panel, Shell } from "@/app/light/shell";
import { viewOf } from "@/lib/library-rules";
import card from "./card.module.css";
import { Head } from "./head";
import styles from "./library.module.css";
import { fewOf, lastShape } from "./shape";
import { SpaceMenu } from "./space-menu";
import { Tabs } from "./tabs";

/** The library before its videos are there, in the same shapes. Nothing in it can be pressed yet. */
export function LibraryLoading({ email, name }: { email?: string; name?: string }) {
  const address = useSearchParams();
  const workspaceId = address.get("in");
  const view = viewOf(address.get("show"));
  const { counts, workspace } = lastShape();
  return (
    <>
      <p role="status" className="sr-only">
        Loading your videos…
      </p>
      <div inert>
        <Shell
          place={workspace && <SpaceMenu workspace={workspace} workspaceId={workspaceId} />}
          account={<AccountButton user={{ email }} name={name} onSky />}
        >
          <main>
            <Head name={name} says="" withRecord workspaceId={workspaceId} />
            <Panel className={styles.panel}>
              <div className={styles.waiting}>
                <Tabs current={view} counts={counts} workspaceId={workspaceId} />
              </div>
              <div className={styles.grid} data-few={fewOf(counts.all)}>
                {Array.from({ length: Math.min(counts.all, 6) }, (_, i) => (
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
