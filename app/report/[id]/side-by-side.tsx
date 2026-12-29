"use client";

import { useState } from "react";
import { Numeral } from "@/app/marks";
import { SIDES, type Segment, type Side } from "@/lib/sync";
import type { Playable } from "@/lib/types";
import { useSideBySide } from "@/lib/use-side-by-side";
import { Bars, barWidth, Controls, gaps, releaseFocus, share, SoundButton } from "./controls";

// Only the look. What the player does is in lib/use-side-by-side.ts.
// Before is hollow, after is solid. The step number is hollow and fills in as
// After plays through the step.

export type Player = ReturnType<typeof useSideBySide>;

const NAME = { before: "Before", after: "After" };
const OTHER = { before: "After", after: "Before" };
const seconds = (t: number) => `${t.toFixed(1)} s`;
const lengthOf = (segment: Segment, side: Side) => segment[side].end - segment[side].start;

/** The last number only fills up to here, like the "Fix is in" frame. Pressing "Fixed" fills the rest. */
const UNDECIDED = 0.5;

/** How much of the big number is solid. */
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
  children,
}: {
  before: Playable;
  after: Playable;
  fixed: boolean;
  /** "Fixed" was just pressed: the last number fills up. */
  filling?: boolean;
  onFilled?(): void;
  /** Beside the number. */
  children: (player: Player) => React.ReactNode;
}) {
  const player = useSideBySide({ before, after });
  const { segments, index } = player;
  const moment = fixed && filling;
  // Before the first step its number is already there, still hollow.
  const number = (segments[moment ? segments.length - 1 : index].step ?? 0) + 1;

  return (
    <div
      data-ended={player.ended || undefined}
      onClick={releaseFocus}
      className="stage mx-auto flex flex-col"
    >
      <div className="grid gap-x-3 gap-y-1 md:grid-cols-2">
        {SIDES.map((side) => (
          <Panel key={side} side={side} player={player} />
        ))}
      </div>
      <div className="sticky bottom-0 z-10 -mx-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 bg-background px-4 pt-3 pb-2 md:static md:mx-0 md:grow md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:grid-rows-[1fr_auto] md:gap-x-8 md:px-0 md:pt-4">
        <Controls {...player} disabled={player.before.failed && player.after.failed} />
        <div
          aria-hidden="true"
          onAnimationEnd={onFilled}
          className={`leading-none [&_.word]:[--outline:4px] md:text-[clamp(6rem,12vw,11rem)] md:[&_.word]:[--outline:7px] ${
            number > 9 ? "text-[2.75rem]" : "text-[4rem]"
          }`}
        >
          {moment ? (
            <Numeral number={number} from={UNDECIDED} />
          ) : (
            <Numeral number={number} fill={filled(player, fixed)} />
          )}
        </div>
        <div className="col-span-full max-md:order-last md:col-span-1 md:justify-self-end">
          {children(player)}
        </div>
        <Strip player={player} />
      </div>
    </div>
  );
}

function Panel({ side, player }: { side: Side; player: Player }) {
  const { waiting, failed } = player[side];
  const after = side === "after";
  return (
    <section aria-label={NAME[side]} data-waiting={waiting} className="min-w-0">
      <div className="flex h-10 items-center gap-2.5 lg:h-14 lg:gap-4">
        <h2 className={`word text-2xl lg:text-[2.1rem] xl:text-[2.6rem] ${after ? "solid" : ""}`}>
          {NAME[side]}
        </h2>
        {/* The delay keeps very short waits from flashing. */}
        <p
          aria-hidden={!waiting}
          className={`rounded-lg border-2 px-2 py-0.5 text-xs font-bold whitespace-nowrap transition-opacity duration-200 lg:text-sm xl:rounded-xl xl:px-3 xl:py-1 xl:text-base ${
            after ? "border-accent bg-accent text-background" : "border-ink"
          } ${waiting ? "opacity-100 delay-150" : "opacity-0"}`}
        >
          Waiting for {OTHER[side]}
        </p>
        <SoundButton
          on={player.sound === side}
          label={`Sound from ${NAME[side]}`}
          onClick={() => player.toggleSound(side)}
          className="-mr-2.5 ml-auto md:mr-0"
        />
      </div>
      <div className={`frame relative ${after ? "after" : ""}`}>
        <video
          {...player.videoProps[side]}
          className={`block aspect-video w-full object-contain transition-opacity duration-200 ${
            waiting ? "opacity-45 delay-150" : ""
          }`}
        />
        {failed && (
          <div
            role="alert"
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background p-4 text-center"
          >
            <p className="text-lg font-bold">This video did not load</p>
            <button type="button" className="btn btn-secondary" onClick={() => player.retry(side)}>
              Try again
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

/** One bar for each step, to drag along, and its number and name to jump to. */
function Strip({ player }: { player: Player }) {
  const { segments, index } = player;
  const [over, setOver] = useState<number | null>(null);
  const hover = (i: number) => ({
    onPointerEnter: (event: React.PointerEvent) => event.pointerType === "mouse" && setOver(i),
    onPointerLeave: () => setOver(null),
  });

  return (
    <section aria-label="Steps" className="col-span-full pt-2 md:pt-4">
      <Bars {...player} hover={hover} />
      <ol className={gaps(segments)}>
        {segments.map((segment, i) => (
          <li key={i} {...hover(i)} className={`relative ${barWidth(segment)}`}>
            <button
              type="button"
              aria-current={i === index ? "step" : undefined}
              aria-label={segment.step === null ? segment.label : undefined}
              onClick={() => player.seek(i)}
              className="group @container flex min-h-9 w-full flex-col cursor-pointer rounded-md text-left md:min-h-12"
            >
              {segment.step !== null && (
                <span className="flex items-baseline gap-2 pt-1">
                  <span
                    className={`wide shrink-0 max-md:text-sm md:text-lg ${i === index ? "" : "max-md:text-muted"}`}
                  >
                    {segment.step + 1}
                  </span>
                  <span className="sr-only min-w-0 text-sm leading-tight wrap-anywhere group-hover:underline group-aria-[current]:font-bold @min-[5.5rem]:not-sr-only @min-[5.5rem]:line-clamp-2 @min-[10rem]:text-base @min-[10rem]:leading-tight">
                    {segment.label}
                  </span>
                </span>
              )}
              <span
                className={`pointer-events-none absolute bottom-full z-10 mb-7 w-max max-w-72 rounded-xl border-2 border-ink bg-background px-3 py-2 text-sm group-focus-visible:block ${
                  i < segments.length / 2 ? "left-0" : "right-0"
                } ${over === i ? "block" : "hidden"}`}
              >
                <span aria-hidden="true" className="block font-bold wrap-anywhere">
                  {segment.label}
                </span>
                <span className="flex gap-4">
                  {SIDES.map((side) => (
                    <span key={side} className={side === "after" ? "font-bold text-accent" : ""}>
                      {NAME[side]} {seconds(lengthOf(segment, side))}
                    </span>
                  ))}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
