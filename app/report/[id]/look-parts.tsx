"use client";

import type { Segment, Side } from "@/lib/sync";
import type { Recording } from "@/lib/types";
import type { useSideBySide } from "@/lib/use-side-by-side";

// Exploration only: what the two visual directions share. No look lives here.

export type Player = ReturnType<typeof useSideBySide>;

export type LookProps = {
  before: Recording;
  after: Recording;
  title: string;
  fixed: boolean;
  result: React.ReactNode;
  history: React.ReactNode;
};

export const NAME = { before: "Before", after: "After" };
export const OTHER = { before: "After", after: "Before" };
export const seconds = (t: number) => `${t.toFixed(1)} s`;
export const lengthOf = (segment: Segment, side: Side) => segment[side].end - segment[side].start;

/** How much of a segment one side has played, from 0 to 1. */
export function played({ segments, index, time }: Player, i: number, side: Side): number {
  if (i !== index) return i < index ? 1 : 0;
  const own = lengthOf(segments[i], side);
  return own ? Math.min(1, Math.max(0, (time - segments[i].start) / own)) : 1;
}

/** After a mouse click, gives the space key back to play and pause. */
export function releaseFocus(event: React.MouseEvent) {
  if (event.detail > 0) (document.activeElement as HTMLElement | null)?.blur();
}

/** Drag to scrub. The element's children must be the segments, in order. */
export function scrub(player: Player, axis: "x" | "y") {
  function jump(event: React.PointerEvent<HTMLElement>) {
    const parts = [...event.currentTarget.children].map((part) => {
      const box = part.getBoundingClientRect();
      return axis === "x" ? { from: box.left, size: box.width } : { from: box.top, size: box.height };
    });
    const pointer = axis === "x" ? event.clientX : event.clientY;
    const at = Math.max(0, parts.findLastIndex((part) => part.from <= pointer));
    const share = Math.min(1, Math.max(0, (pointer - parts[at].from) / parts[at].size));
    const { start, length } = player.segments[at];
    player.seek(at, start + share * length);
  }
  return {
    "aria-hidden": true,
    onPointerDown(event: React.PointerEvent<HTMLElement>) {
      if (event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      jump(event);
    },
    onPointerMove(event: React.PointerEvent<HTMLElement>) {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) jump(event);
    },
  };
}

export function PlayButton({ player, className }: { player: Player; className: string }) {
  const { playing, ended } = player;
  return (
    <button
      type="button"
      aria-label={playing ? "Pause" : ended ? "Play again" : "Play"}
      onClick={player.toggle}
      disabled={player.before.failed && player.after.failed}
      className={`flex shrink-0 cursor-pointer items-center justify-center disabled:opacity-50 ${className}`}
    >
      <svg viewBox="0 0 24 24" className="size-1/2 fill-current" aria-hidden="true">
        {playing ? (
          <path d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z" />
        ) : ended ? (
          <path
            d="M5 12a7 7 0 1 0 2.2-5.1M7 3v4.2h4.2"
            className="fill-none stroke-current stroke-2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <path d="M8 5v14l11-7z" />
        )}
      </svg>
    </button>
  );
}

export function SoundButton({ player, side }: { player: Player; side: Side }) {
  const on = player.sound === side;
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={`Sound from ${NAME[side]}`}
      onClick={() => player.toggleSound(side)}
      className={`flex size-11 shrink-0 cursor-pointer items-center justify-center ${on ? "" : "text-muted"}`}
    >
      <svg viewBox="0 0 24 24" className="size-5 fill-none stroke-current stroke-2" aria-hidden="true">
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" className="fill-current" strokeLinejoin="round" />
        <path
          d={on ? "M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" : "m16 9.5 5 5m0-5-5 5"}
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}

/** The video, dimmed with a label while it waits. The look styles the frame and the label. */
export function Screen({
  player,
  side,
  className,
  labelClassName,
}: {
  player: Player;
  side: Side;
  className: string;
  labelClassName: string;
}) {
  const { waiting, failed } = player[side];
  return (
    <div className={`relative aspect-video overflow-hidden bg-panel ${className}`}>
      <video
        {...player.videoProps[side]}
        className={`size-full object-contain transition-opacity duration-200 ${
          waiting ? "opacity-45 delay-150" : ""
        }`}
      />
      {/* The delay keeps very short waits from flashing. */}
      <p
        aria-hidden={!waiting}
        className={`absolute transition-opacity duration-200 ${labelClassName} ${
          waiting ? "opacity-100 delay-150" : "opacity-0"
        }`}
      >
        Waiting for {OTHER[side]}
      </p>
      {failed && (
        <div
          role="alert"
          className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-panel p-4 text-center"
        >
          <p className="font-medium">This video did not load</p>
          <button type="button" className="btn btn-secondary" onClick={() => player.retry(side)}>
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
