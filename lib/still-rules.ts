// The one small picture of a recording: where it is and what it shows. No browser or server APIs.
import type { Step } from "./types";

export const STILL_WIDTH = 960;
export const STILL_TYPE = "image/jpeg";

/** Next to the video, so deleting the report's folder takes it too. */
export const stillPath = (videoPath: string) => `${videoPath}.jpg`;

/**
 * Seconds. Near the end of the last step, where the bug or the fix has had time to show, but not
 * at the very end, where people reach for the Stop button.
 */
export function stillTime(steps: Step[], duration: number): number {
  const start = Math.min(steps.at(-1)?.t ?? 0, duration);
  return start + (duration - start) * 0.8;
}
