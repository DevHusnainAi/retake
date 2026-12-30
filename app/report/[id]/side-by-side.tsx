"use client";

import { Numeral } from "@/app/marks";
import { SIDES } from "@/lib/sync";
import type { Reply } from "@/lib/story";
import type { Playable } from "@/lib/types";
import { useLarge } from "@/lib/use-large";
import { usePlayerHandle, type PlayerHandle } from "@/lib/use-player-handle";
import { useSideBySide } from "@/lib/use-side-by-side";
import { Clock, Controls, lengthOf, releaseFocus, share } from "./controls";
import { Panel } from "./panel";
import { Stage } from "./stage";
import { Steps } from "./steps";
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

export function SideBySide({
  before,
  after,
  fixed,
  filling = false,
  onFilled,
  rest,
  handle,
  replies,
  next,
  activity,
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
  handle?: React.Ref<PlayerHandle>;
  /** Marked on the timeline. */
  replies?: Reply[];
  /** What to do next, in a card under Before. With the steps below it. */
  next?: React.ReactNode;
  /** In a card under After. */
  activity?: React.ReactNode;
  /** At the end of the row under the videos. */
  children?: (player: Player) => React.ReactNode;
}) {
  const player = useSideBySide({ before, after }, rest);
  usePlayerHandle(handle, player);
  const { large, toggle, place } = useLarge();
  const { segments, index } = player;
  const moment = fixed && filling;
  const { step } = segments[moment ? segments.length - 1 : index];

  const failed = player.before.failed && player.after.failed;
  return (
    <>
      <div {...place}>
        <div data-large={large ?? undefined} onClick={releaseFocus} data-fixed={fixed || undefined} className="player">
          <Stage>
            {SIDES.map((side) => (
              <Panel
                key={side}
                side={side}
                player={player}
                still={(side === "before" ? before : after).still}
                large={large === side}
                onLarge={() => toggle(side)}
              />
            ))}
          </Stage>
          <div className="bar">
            <Controls {...player} disabled={failed}>
              {step !== null && (
                <div aria-hidden="true" onAnimationEnd={onFilled} className="text-[1.75rem] leading-none">
                  {moment ? (
                    <Numeral number={step + 1} from={UNDECIDED} />
                  ) : (
                    <Numeral number={step + 1} fill={filled(player, fixed)} />
                  )}
                </div>
              )}
            </Controls>
            <Strip player={player} replies={replies} />
            <Clock {...player} />
            <div className="actions empty:hidden">{children?.(player)}</div>
          </div>
        </div>
      </div>
      {activity && (
        <div className="two-cards">
          <div className="panel">
            {next}
            <Steps segments={segments} index={index} seek={player.seek} disabled={failed} />
          </div>
          <div className="panel">{activity}</div>
        </div>
      )}
    </>
  );
}
