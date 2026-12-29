// Rules for steps, time and size, shared by the recorder and the edit page. No browser APIs.
import type { Draft, DraftStep, Step } from "./types";

export const LIMIT = 5 * 60;

/** Two steps closer than this cannot be told apart, and count as a double click. */
export const MIN_GAP = 0.1;

/** What to call a step: its name, or its place in the list while it has none. */
export const stepName = (step: DraftStep, index: number) => step.label.trim() || `Step ${index + 1}`;

/** Bugs gain a new step, kept in time order. Retakes fill in the next step that has no time yet. */
export function markStep(kind: Draft["kind"], steps: DraftStep[], t: number): DraftStep[] {
  if (steps.some((s) => s.t !== null && Math.abs(s.t - t) < MIN_GAP)) return steps;
  if (kind === "bug") return sortSteps([...steps, { id: crypto.randomUUID(), label: "", t }]);
  const next = steps.findIndex((s) => s.t === null);
  return steps.map((s, i) => (i === next ? { ...s, t } : s));
}

export const sortSteps = (steps: DraftStep[]) => steps.toSorted((a, b) => (a.t ?? 0) - (b.t ?? 0));

/** The first thing that stops these steps from being saved, or null. */
export function stepProblem(steps: DraftStep[]): { index: number; text: string } | null {
  let last = -1;
  for (const [index, step] of steps.entries()) {
    if (step.t === null) return { index, text: `Mark “${stepName(step, index)}” first.` };
    if (step.t - last < MIN_GAP) {
      const before = stepName(steps[index - 1], index - 1);
      return { index, text: `This has to come after “${before}”. Move one of them.` };
    }
    last = step.t;
  }
  return null;
}

/** Steps ready to save. Call only when stepProblem() found nothing. */
export const finalSteps = (steps: DraftStep[]): Step[] =>
  steps.map((s, i) => ({ id: s.id, label: stepName(s, i), t: s.t ?? 0 }));

/** 83.46 becomes "1:23", or "1:23.4" with tenths. Always rounds down, like a clock. */
export function formatTime(seconds: number, tenths = false): string {
  const total = Math.floor(seconds * 10 + 1e-6);
  const s = Math.floor(total / 10);
  const text = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  return tenths ? `${text}.${total % 10}` : text;
}

export const AUDIO_BITRATE = 128_000;

/** At most 1920x1080, never bigger than the source, and even because H.264 needs that. */
export function fitSize(width: number, height: number, maxWidth = 1920, maxHeight = 1080) {
  const scale = Math.min(1, maxWidth / width, maxHeight / height);
  const even = (n: number) => Math.max(2, Math.floor((n * scale) / 2) * 2);
  return { width: even(width), height: even(height) };
}

/** 3 Mbps, or less when picture and sound together would not fit in 45 MB. */
export function videoBitrate(duration: number): number {
  return Math.floor(Math.min(3_000_000, (45_000_000 * 8) / duration - AUDIO_BITRATE));
}

/** The webcam circle, as shares of the picture height. The edit page and the final video both use it. */
export const CAM = { size: 0.24, margin: 0.03 };
