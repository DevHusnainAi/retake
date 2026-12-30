"use client";

import { useImperativeHandle } from "react";
import { formatTime } from "./steps";
import { findMoment, type Moment, type Segment } from "./sync";

/** What the page around a player can ask of it. */
export type PlayerHandle = {
  pause(): void;
  moment(): Moment;
  /** The time of that moment, as the player shows it. */
  clock(): string;
  show(moment: Moment): void;
};

export function usePlayerHandle(
  ref: React.Ref<PlayerHandle> | undefined,
  { segments, index, time, playing, toggle, seek }: {
    segments: Segment[];
    index: number;
    time: number;
    playing: boolean;
    toggle(): void;
    seek(index: number, time: number): void;
  },
) {
  useImperativeHandle(ref, () => ({
    pause() {
      if (playing) toggle();
    },
    moment: () => ({
      step: segments[index].step,
      seconds: Math.max(0, time - segments[index].start),
    }),
    clock: () => formatTime(time, true),
    show(moment) {
      const at = findMoment(segments, moment);
      if (at) seek(at.index, at.time);
    },
  }));
}
