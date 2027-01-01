// What a report's status is, and what the server accepts. No browser or server APIs.
import type { Recording, Step } from "./types";

export type Status = "open" | "fix_in" | "fixed" | "still_broken";

/** For agents and in the text of "Copy for AI". These words stay, because agents know them. */
export const STATUS_TEXT: Record<Status, string> = {
  open: "Open",
  fix_in: "Fix is in",
  fixed: "Fixed",
  still_broken: "Still broken",
};

/** For people, and for any kind of video. */
export const STATUS_WORDS: Record<Status, string> = {
  open: "Waiting",
  fix_in: "Changed",
  fixed: "Done",
  still_broken: "Not yet",
};

/** A plain video is only to watch and comment on. One with steps, a retake or a claim has a status to show. */
export const showsStatus = (status: Status, steps: number, hasRetake: boolean) =>
  hasRetake || steps > 0 || status !== "open";

/**
 * A result clears the developer's claim, so a claim is always newer than the last result.
 * A new retake has no result yet, which makes the report open again unless a fix is in.
 */
export function statusOf(
  fixClaimedAt: number | null,
  newestRetake: Pick<Recording, "verdict"> | undefined,
): Status {
  if (fixClaimedAt !== null) return "fix_in";
  return newestRetake?.verdict ?? "open";
}

/** What the maker has to do: retake a fix that came in, or say what the newest retake showed. */
export type Need = "retake" | "result";

export function needOf(
  fixClaimedAt: number | null,
  newestRetake: Pick<Recording, "verdict" | "createdAt"> | undefined,
): Need | null {
  const waits = newestRetake !== undefined && !newestRetake.verdict;
  if (fixClaimedAt === null) return waits ? "result" : null;
  // A retake from before the fix came in does not show it.
  return waits && newestRetake.createdAt > fixClaimedAt ? "result" : "retake";
}

export const MAX_TEXT = 120;
/** For people and workspaces. */
export const MAX_NAME = 60;
/** What to call someone with an account. Nobody is asked for a name at sign-up. */
export const shownName = (email: string, name?: string) => name ?? email.slice(0, email.lastIndexOf("@"));
/** The answer to saving a bug into a workspace that its maker has left. */
export const LEFT_WORKSPACE = "You are not in this workspace any more. Press “Get the link” again to save this video only for you.";
const MAX_STEPS = 200;
/** The recorder stops at 5 minutes. The last moments of video can run a little past that. */
const MAX_SECONDS = 5 * 60 + 15;

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const isId = (value: unknown): value is string =>
  typeof value === "string" && UUID.test(value);

/** 192 random bits in base64url. */
export const isToken = (value: unknown): value is string =>
  typeof value === "string" && /^[\w-]{32}$/.test(value);

/** What the browser sends about a recording. The video goes straight to storage. */
export type NewRecording = {
  id: string;
  reportId: string;
  kind: Recording["kind"];
  /** The name of the bug. Not used for a retake. */
  title: string;
  /** Where a new bug goes. Empty means "Mine". A retake goes where its report is. */
  workspaceId?: string | null;
  steps: Step[];
  duration: number;
};

/** Trimmed, or null when it is empty or too long. */
export const cleanText = (value: unknown, max = MAX_TEXT) => {
  const text = typeof value === "string" ? value.trim() : "";
  return text.length > 0 && text.length <= max ? text : null;
};

/** Returns a clean copy, or the reason it cannot be saved. The input can be anything. */
export function checkRecording(input: unknown): NewRecording | string {
  const { id, reportId, kind, title, workspaceId, steps, duration } = (input ?? {}) as Record<
    string,
    unknown
  >;
  if (!isId(id) || !isId(reportId) || (kind !== "bug" && kind !== "retake")) {
    return "This recording is not valid.";
  }
  const name = kind === "bug" ? cleanText(title) : "";
  if (name === null) return `Give the video a name of up to ${MAX_TEXT} characters.`;
  const home = kind === "bug" ? (workspaceId ?? null) : null;
  if (home !== null && !isId(home)) return "This workspace is not valid.";
  if (typeof duration !== "number" || !(duration > 0 && duration <= MAX_SECONDS)) {
    return "This recording is too long, or has no length.";
  }
  // A video can have none. Only comparing two needs them.
  if (!Array.isArray(steps)) return "This recording is not valid.";
  if (steps.length > MAX_STEPS) return `A recording can have up to ${MAX_STEPS} steps.`;

  const clean: Step[] = [];
  let last = 0;
  for (const [i, step] of steps.entries()) {
    const label = cleanText(step?.label);
    const t = step?.t;
    if (!label) return `Step ${i + 1} needs a name of up to ${MAX_TEXT} characters.`;
    if (typeof t !== "number" || !(t >= last && t <= duration)) {
      return `Step ${i + 1} is not in order, or not inside the recording.`;
    }
    last = t;
    clean.push({ id: String(i + 1), label, t });
  }
  return { id, reportId, kind, title: name, workspaceId: home, steps: clean, duration };
}
