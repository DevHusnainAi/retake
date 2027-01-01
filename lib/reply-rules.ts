// What the server accepts as a reply. No browser or server APIs.
import { cleanText, MAX_NAME } from "./report-rules.ts";
import { findMoment, pairSteps, type Moment, type NoMoment, type Take } from "./sync.ts";
import type { Recording } from "./types";

export const MAX_REPLY = 300;

/** Where a reply is pinned: a moment or the whole video, and the number of the retake that was open. */
export type Pin = (Moment | NoMoment) & { /** Null when there was only the bug. */ retake: number | null };
export type NewReply = Pin & { text: string; /** Empty when the server knows it. */ name: string };

/** Without characters that hide or turn around the text next to them. Line breaks stay, but at most one empty line. */
function cleanLines(value: string) {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(/[^\S\n]+|(?!\n)\p{Cc}/gu, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/ {2,}/g, " ");
}

/** Text of one line, or of several with `lines`. Null when nothing is left to see, or it is too long. */
export function cleanLine(value: unknown, max: number, lines = false) {
  if (typeof value !== "string") return null;
  const plain = value.toWellFormed().replace(/[\u202a-\u202e\u2066-\u2069]/g, "");
  const line = lines ? cleanLines(plain) : plain.replace(/[\s\p{Cc}]+/gu, " ");
  return /[\p{L}\p{N}\p{P}\p{S}]/u.test(line) ? cleanText(line, max) : null;
}

const isWhole = (retake: unknown, step: unknown, seconds: unknown) =>
  (retake === null || typeof retake === "number") && step === null && seconds === null;

/** The row to save, or the reason it cannot be saved. The input can be anything. */
export function checkReply(
  input: unknown,
  /** Of the report, oldest first. */
  recordings: (Take & Pick<Recording, "id" | "kind">)[],
  /** Replaces the one that was sent. */
  knownName?: string,
) {
  const { name, text, retake, step, seconds } = (input ?? {}) as Record<string, unknown>;
  const cleanName = knownName ?? cleanLine(name, MAX_NAME);
  if (!cleanName) return `Enter a name of up to ${MAX_NAME} characters.`;
  const reply = cleanLine(text, MAX_REPLY, true);
  if (!reply) return `Write a comment of up to ${MAX_REPLY} characters.`;

  const bug = recordings.find((r) => r.kind === "bug");
  const open =
    typeof retake === "number" ? recordings.filter((r) => r.kind === "retake")[retake - 1] : bug;
  const saved = { name: cleanName, text: reply, retake_id: !open || open === bug ? null : open.id };
  if (open && isWhole(retake, step, seconds)) return { ...saved, step: null, seconds: null };
  const isMoment =
    (retake === null || typeof retake === "number") &&
    (step === null || typeof step === "number") &&
    typeof seconds === "number" &&
    seconds >= 0;
  const found = bug && open && isMoment && findMoment(pairSteps(bug, open), { step, seconds });
  if (!found) return "This moment is not in the video. Reload the page and try again.";
  return { ...saved, step: step as Moment["step"], seconds: found.seconds };
}
