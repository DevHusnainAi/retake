import { LIMIT } from "@/lib/steps";

/** Why a recording stopped by itself. The reason is in the address. */
export const ENDED: Record<string, string> = {
  limit: `Recording stopped at the ${LIMIT / 60} minute limit. Everything up to there is here.`,
  storage: "Recording stopped because this browser ran out of space. Everything up to there is here.",
};
