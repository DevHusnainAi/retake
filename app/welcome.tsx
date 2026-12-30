"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { preload } from "react-dom";
import { CAPTION, picture, REST } from "@/lib/example";
import type { getExample } from "@/lib/reports";
import { SIDES } from "@/lib/sync";
import { Header } from "./header";
import { SideBySide, type Player } from "./report/[id]/side-by-side";
import { Stage, StageSide } from "./report/[id]/stage";
import { RecordLink, UnfinishedList } from "./report-list";

type Example = NonNullable<Awaited<ReturnType<typeof getExample>>>;

const PICTURES = { before: picture("before"), after: picture("after") };

/** The home page of someone without reports: what Retake does, and a real report playing.
 * `children` is the account of someone who has one. */
export function Welcome({ example, children }: { example: Example | null; children?: React.ReactNode }) {
  const [broken, setBroken] = useState(false);
  const plays = example && !broken;

  if (plays) for (const side of SIDES) preload(PICTURES[side], { as: "image", fetchPriority: "high" });
  return (
    <>
      <Header>
        {!children && (
          <Link href="/sign-in" className="link text-muted">
            Sign in
          </Link>
        )}
      </Header>
      <main className="col pb-6 [--around:18.5rem]">
        <UnfinishedList />
        <h1 className="wide pt-1.5 text-[clamp(1.5rem,7.9vw,2.25rem)] leading-[1.14] md:pt-6 md:text-[3.5rem]">
          <span className="block text-muted">Show the bug.</span> Prove it’s fixed.
        </h1>
        <div className="mt-3.5 mb-3.5 grid md:mt-5.5 md:mb-8.5 md:justify-start">
          <RecordLink />
        </div>
        {plays ? (
          <SideBySide
            before={example.bug}
            after={example.retake}
            fixed={example.status === "fixed"}
            rest={REST}
            pictures={PICTURES}
          >
            {(player) => <Caption player={player} onBroken={() => setBroken(true)} />}
          </SideBySide>
        ) : (
          <EmptyStage />
        )}
        {children}
      </main>
    </>
  );
}

function Caption({ player, onBroken }: { player: Player; onBroken(): void }) {
  const broken = player.before.failed || player.after.failed;
  useEffect(() => {
    if (broken) onBroken();
  }, [broken, onBroken]);
  return <p className="text-muted">{CAPTION}</p>;
}

/** Without the example: the same idea as a picture. */
function EmptyStage() {
  return (
    <Stage aria-hidden="true">
      <StageSide side="before">
        <div className="aspect-video rounded-lg border border-line bg-soft" />
      </StageSide>
      <StageSide side="after">
        <div className="aspect-video rounded-lg border border-accent bg-soft" />
      </StageSide>
    </Stage>
  );
}
