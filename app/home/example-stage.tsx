"use client";

import { useEffect, useState } from "react";
import { SideBySide, type Player } from "@/app/report/[id]/side-by-side";
import { Stage, StageSide } from "@/app/report/[id]/stage";
import { CAPTION, picture, REST } from "@/lib/example";
import type { getExample } from "@/lib/reports";

export type Example = NonNullable<Awaited<ReturnType<typeof getExample>>>;

/** A real bug and its retake, playing. */
export function ExampleStage({ example }: { example: Example | null }) {
  const [broken, setBroken] = useState(false);
  if (!example || broken) return <EmptyStage />;
  return (
    <SideBySide
      before={{ ...example.bug, still: picture("before") }}
      after={{ ...example.retake, still: picture("after") }}
      fixed={example.status === "fixed"}
      rest={REST}
    >
      {(player) => <Caption player={player} onBroken={() => setBroken(true)} />}
    </SideBySide>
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
        <div className="aspect-video rounded-xl border border-line bg-soft" />
      </StageSide>
      <StageSide side="after">
        <div className="aspect-video rounded-xl border border-accent bg-soft" />
      </StageSide>
    </Stage>
  );
}
