import type { Step } from "./types";

// Cuts the before and after videos into matching segments that share one timeline.
// A segment lasts as long as its slower side; the faster side waits at its own end.

export type Side = "before" | "after";
export const SIDES: Side[] = ["before", "after"];

export type Take = { steps: Step[]; duration: number };
type Range = { start: number; end: number };

export type Segment = {
  /** Its place in the step list, or null for the part before the first step. */
  step: number | null;
  label: string;
  /** Shared seconds. */
  start: number;
  length: number;
  /** Seconds in that side's own video. */
  before: Range;
  after: Range;
};

/** Where each part of one video starts, plus its end. Never goes backwards or past the end. */
function cuts({ steps, duration }: Take, count: number): number[] {
  const points = [0];
  for (let i = 0; i < count; i++) {
    // A side with fewer steps has nothing left to show, so it waits at its end.
    const t = steps[i]?.t ?? duration;
    points.push(Math.max(points[i], Math.min(t, duration)));
  }
  return [...points, duration];
}

export function pairSteps(before: Take, after: Take): Segment[] {
  const count = Math.max(before.steps.length, after.steps.length);
  const b = cuts(before, count);
  const a = cuts(after, count);
  const segments: Segment[] = [];
  let start = 0;
  for (let i = 0; i <= count; i++) {
    const length = Math.max(b[i + 1] - b[i], a[i + 1] - a[i]);
    if (i === 0 && count > 0 && length === 0) continue;
    segments.push({
      step: i === 0 ? null : i - 1,
      label:
        i === 0
          ? count === 0 ? "Whole video" : "Start"
          : before.steps[i - 1]?.label || after.steps[i - 1]?.label || `Step ${i}`,
      start,
      length,
      before: { start: b[i], end: b[i + 1] },
      after: { start: a[i], end: a[i + 1] },
    });
    start += length;
  }
  return segments;
}

/** Shared time to one video's time. Past its end of the segment, the video holds there. */
export function toVideo(segment: Segment, side: Side, shared: number): number {
  const { start, end } = segment[side];
  return Math.min(end, start + Math.max(0, shared - segment.start));
}

/** One video's time to shared time, within the segment. */
export function toShared(segment: Segment, side: Side, time: number): number {
  const { start, end } = segment[side];
  return segment.start + Math.max(0, Math.min(end, time) - start);
}

/**
 * A moment by its place in a step. The shared time of the same moment is different beside
 * every retake, because a segment lasts as long as its slower side. This is not.
 */
export type Moment = {
  /** As in Segment. */
  step: number | null;
  /** Shared seconds since the step began. */
  seconds: number;
};

/** For what is about the whole video. */
export type NoMoment = { step: null; seconds: null };

/** Where a moment is in these segments, or null when they have no such step or it is not one. */
export function findMoment(segments: Segment[], { step, seconds }: Moment | NoMoment) {
  if (seconds === null) return null;
  const index = segments.findIndex((segment) => segment.step === step);
  if (index < 0) return null;
  const { start, length } = segments[index];
  const inside = Math.min(seconds, length);
  return { index, seconds: inside, /** Shared. */ time: start + inside };
}
