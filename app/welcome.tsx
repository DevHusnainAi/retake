"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { preload } from "react-dom";
import { CAPTION, picture, REST } from "@/lib/example";
import type { getExample } from "@/lib/reports";
import { SIDES } from "@/lib/sync";
import { DraftList, useDrafts } from "./drafts";
import { Header } from "./header";
import { SideBySide, type Player } from "./report/[id]/side-by-side";
import { Stage, StageSide } from "./report/[id]/stage";
import { RecordLink } from "./record-link";

type Example = NonNullable<Awaited<ReturnType<typeof getExample>>>;

const PICTURES = { before: picture("before"), after: picture("after") };

/** The home page of someone without bugs: what Retake does, and a real bug and its retake playing. */
export function Welcome({ example }: { example: Example | null }) {
  const [broken, setBroken] = useState(false);
  const plays = example && !broken;
  const { drafts, remove } = useDrafts();

  if (plays) for (const side of SIDES) preload(PICTURES[side], { as: "image", fetchPriority: "high" });
  return (
    <>
      <Header>
        <Link href="/sign-in" className="link text-muted">
          Sign in
        </Link>
      </Header>
      {/* On a phone the videos are as wide as the headline and the button. */}
      <main className="col pb-8 [--around:0rem]">
        {drafts && drafts.length > 0 && (
          <section aria-label="Unfinished recordings" className="mb-12">
            <DraftList drafts={drafts} onDelete={remove} />
          </section>
        )}
        <div className="mb-1 grid items-end gap-3 md:mt-6 md:mb-5 md:grid-cols-[auto_minmax(0,22rem)] md:justify-between md:gap-8">
          <h1 className="wide text-[clamp(1.5rem,7.9vw,2.25rem)] leading-[1.1] md:text-[clamp(2.5rem,4.2vw,4rem)]">
            <span className="block text-muted">Show the bug.</span> Prove it’s fixed.
          </h1>
          <div className="grid gap-3 md:pb-1.5">
            <p className="text-pretty text-muted max-md:hidden">
              Record a bug, then the same steps after the fix. Both play side by side.
            </p>
            <RecordLink />
          </div>
        </div>
        {plays ? (
          <SideBySide
            before={{ ...example.bug, still: PICTURES.before }}
            after={{ ...example.retake, still: PICTURES.after }}
            fixed={example.status === "fixed"}
            rest={REST}
          >
            {(player) => <Caption player={player} onBroken={() => setBroken(true)} />}
          </SideBySide>
        ) : (
          <EmptyStage />
        )}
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
