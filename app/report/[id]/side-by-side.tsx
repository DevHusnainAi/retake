"use client";

import { Numeral } from "@/app/marks";
import { SIDES, type Side } from "@/lib/sync";
import type { Reply } from "@/lib/story";
import type { Playable } from "@/lib/types";
import { useLarge } from "@/lib/use-large";
import { usePlayerHandle, type PlayerHandle } from "@/lib/use-player-handle";
import { useSideBySide } from "@/lib/use-side-by-side";
import { Clock, Controls, lengthOf, releaseFocus, share } from "./controls";
import { Panel } from "./panel";
import { Stage } from "./stage";
import { Strip } from "./strip";

// Only the look. What the player does is in lib/use-side-by-side.ts.
// The step number is grey and fills in as After plays through the step.

export type Player = ReturnType<typeof useSideBySide>;

/** The last number only fills up to here. Pressing "Fixed" fills the rest. */
const UNDECIDED = 0.5;

/** How much of the big number is filled. */
function filled({ segments, index, time }: Player, fixed: boolean): number {
  const segment = segments[index];
  if (segment.step === null) return 0;
  const done = share(time - segment.start, lengthOf(segment, "after"));
  return index === segments.length - 1 && !fixed ? done * UNDECIDED : done;
}

export function goToEnd(player: Player) {
  const last = player.segments.length - 1;
  const { start, length } = player.segments[last];
  player.seek(last, start + length);
}

export function SideBySide({
  before,
  after,
  fixed,
  filling = false,
  onFilled,
  rest,
  pictures,
  handle,
  replies,
  children,
}: {
  before: Playable;
  after: Playable;
  fixed: boolean;
  /** "Fixed" was just pressed: the last number fills up. */
  filling?: boolean;
  onFilled?(): void;
  /** Plays by itself, without sound, and rests this many seconds before it starts again. */
  rest?: number;
  /** Shown until the videos load. */
  pictures?: Record<Side, string>;
  handle?: React.Ref<PlayerHandle>;
  /** Marked on the timeline. */
  replies?: Reply[];
  /** At the end of the row under the videos. */
  children: (player: Player) => React.ReactNode;
}) {
  const player = useSideBySide({ before, after }, rest);
  usePlayerHandle(handle, player);
  const { large, toggle, place } = useLarge();
  const { segments, index } = player;
  const moment = fixed && filling;
  // Before the first step its number is already there, still grey.
  const number = (segments[moment ? segments.length - 1 : index].step ?? 0) + 1;

  return (
    <div {...place}>
      <div data-large={large ?? undefined} onClick={releaseFocus} data-fixed={fixed || undefined} className="player">
        <Stage>
          {SIDES.map((side) => (
            <Panel
              key={side}
              side={side}
              player={player}
              picture={pictures?.[side]}
              large={large === side}
              onLarge={() => toggle(side)}
            />
          ))}
        </Stage>
        <div className="bar">
          <Controls {...player} disabled={player.before.failed && player.after.failed}>
            <div aria-hidden="true" onAnimationEnd={onFilled} className="text-[2rem] leading-none">
              {moment ? (
                <Numeral number={number} from={UNDECIDED} />
              ) : (
                <Numeral number={number} fill={filled(player, fixed)} />
              )}
            </div>
          </Controls>
          <Strip player={player} replies={replies} />
          <Clock {...player} />
          <div className="actions empty:hidden">{children(player)}</div>
        </div>
      </div>
    </div>
  );
}
