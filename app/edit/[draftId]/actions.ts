"use server";

import { getReport } from "@/lib/reports";
import type { Playable } from "@/lib/types";

/** The video that a retake is of. Null when whoever asks may not see it, or it was deleted. */
export async function findFirstVideo(reportId: string): Promise<Playable | null> {
  const found = await getReport(reportId);
  if (!found) return null;
  const { steps, duration, video, still } = found.bug;
  return { steps, duration, video, still };
}
