// Cutting the start and the end of a recording before it is shared. No browser APIs.
import type { DraftStep } from "./types";

/** What stays, in seconds of the whole recording. */
export type Cut = { from: number; to: number };
export type Side = keyof Cut;

/** At least this much stays. */
export const MIN_KEPT = 1;

/** How far each end can go: never past a step, because a step without its moment could not be compared. */
export function cutLimits({ from, to }: Cut, steps: DraftStep[], duration: number) {
  const marked = steps.flatMap(({ t }) => (t === null ? [] : [t]));
  return {
    from: Math.max(0, Math.min(to - MIN_KEPT, ...marked)),
    to: Math.min(duration, Math.max(from + MIN_KEPT, ...marked)),
  };
}

/** One end at another place, as near as it can go. */
export function moveEnd(cut: Cut, side: Side, at: number, steps: DraftStep[], duration: number): Cut {
  const limits = cutLimits(cut, steps, duration);
  return side === "from"
    ? { ...cut, from: Math.max(0, Math.min(at, limits.from)) }
    : { ...cut, to: Math.min(duration, Math.max(at, limits.to)) };
}

/** Undefined when nothing is cut, so that such a recording is made exactly as before. */
export const realCut = (cut: Cut, duration: number) => (cut.from <= 0 && cut.to >= duration ? undefined : cut);

/** The moments of the steps in the video that is left. */
export const stepsIn = <S extends DraftStep>(steps: S[], { from, to }: Cut): S[] =>
  steps.map((step) => (step.t === null ? step : { ...step, t: Math.max(0, Math.min(step.t, to) - from) }));
