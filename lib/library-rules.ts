// What the library shows. No browser or server APIs.
import type { Need, Status } from "./report-rules";

export type Bug = {
  id: string;
  title: string;
  /** The names of its steps. */
  steps: string[];
  status: Status;
  /** Why it needs you. Null when it does not. */
  need: Need | null;
  createdAt: number;
  /** The maker's name in the workspace. Null in "Mine". */
  madeBy: string | null;
  /** The address of a picture. Null when there is none. */
  before: string | null;
  /** The newest retake, or null when there is none yet. */
  after: { still: string | null } | null;
  /** The token of its share link. Null while the link is off. */
  link: string | null;
  /** Of its first recording, in seconds. */
  duration: number;
  /** Everyone who commented or reacted, the first one first. */
  people: Commenter[];
  /** How many people watched it. 0 when that is not for this user. */
  watched: number;
};

/** `agent` is the name of their key when an AI wrote it. `last` is their newest comment: null for only reactions. */
export type Commenter = { name: string; agent: string | null; last: number | null };

export type Filter = "all" | "needs-you" | "retaken";
/** What the library can show: some of the videos, or the recordings that are not saved yet. */
export type View = Filter | "drafts";

const IS_IN: Record<Filter, (bug: Pick<Bug, "need" | "after">) => boolean> = {
  all: () => true,
  "needs-you": ({ need }) => need !== null,
  retaken: ({ after }) => after !== null,
};

/** The one in the address. Anything unknown is "all". */
export const viewOf = (value: string | null): View =>
  value === "needs-you" || value === "retaken" || value === "drafts" ? value : "all";

/** Whether every word of the search is in the text. */
export const hasWords = (text: string, search: string) =>
  search.toLowerCase().split(/\s+/).every((word) => text.toLowerCase().includes(word));

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
const count = (n: number, what: string) => `${WORDS[n] ?? n} ${what}${n === 1 ? "" : "s"}`;

/** The headline: what is on the screen, in a few words. */
export function headline({
  view,
  searching,
  shown,
  total,
}: {
  view: View;
  searching: boolean;
  /** How many the page shows. */
  shown: number;
  /** How many there are, whatever the search. */
  total: number;
}): string {
  if (view === "drafts") return searching ? `${count(shown, "draft")} found.` : `${count(shown, "draft")}.`;
  if (searching) return `${count(shown, "video")} found.`;
  if (view === "needs-you") return shown === 0 ? "Nothing needs you." : `${count(shown, "video")} ${shown === 1 ? "needs" : "need"} you.`;
  if (view === "retaken") return `${count(shown, "video")} recorded again.`;
  return total === 0 ? "Record your first video." : `${count(shown, "video")}.`;
}

type Library = { counts: Record<Filter, number>; shown: Bug[] };

/**
 * The counts are for the whole list. The search only narrows down what is shown: every word has to be
 * in the title or in a step. The newest comes first.
 */
export function lookThrough(bugs: Bug[], filter: Filter, search: string): Library {
  const amount = (of: Filter) => bugs.filter(IS_IN[of]).length;
  return {
    counts: { all: bugs.length, "needs-you": amount("needs-you"), retaken: amount("retaken") },
    shown: bugs
      .filter((bug) => IS_IN[filter](bug) && hasWords([bug.title, ...bug.steps].join("\n"), search))
      .sort((a, b) => b.createdAt - a.createdAt),
  };
}
