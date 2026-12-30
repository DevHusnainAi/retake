"use client";

import { useImperativeHandle } from "react";
import { formatTime } from "./steps";
import { findMoment, type Moment, type NoMoment, type Segment } from "./sync";

/** What the page around a player can ask of it. */
export type PlayerHandle = {
  pause(): void;
  /** The moment that someone chose, by going there or by pausing. */
  moment(): Moment | NoMoment;
  /** The time of that moment, as the player shows it. Empty when nobody chose one. */
  clock(): string;
  show(moment: Moment | NoMoment): void;
  toEnd(): void;
};

export function usePlayerHandle(
  ref: React.Ref<PlayerHandle> | undefined,
  { segments, index, time, chosen, playing, toggle, seek }: {
    segments: Segment[];
    index: number;
    time: number;
    chosen: boolean;
    playing: boolean;
    toggle(): void;
    seek(index: number, time: number): void;
  },
) {
  useImperativeHandle(ref, () => ({
    pause() {
      if (playing) toggle();
    },
    moment: () =>
      chosen
        ? { step: segments[index].step, seconds: Math.max(0, time - segments[index].start) }
        : { step: null, seconds: null },
    clock: () => (chosen ? formatTime(time, true) : ""),
    show(moment) {
      const at = findMoment(segments, moment);
      if (at) seek(at.index, at.time);
    },
    toEnd() {
      const { start, length } = segments[segments.length - 1];
      seek(segments.length - 1, start + length);
    },
  }));
}
