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
};

export type Filter = "needs-you" | "waiting" | "fixed" | "all";
/** What the library can show: some of the bugs, or the recordings that are not saved yet. */
export type View = Filter | "drafts";

/** Every bug is in exactly one group, so these counts add up to "all". */
export const groupOf = ({ need, status }: Pick<Bug, "need" | "status">): Exclude<Filter, "all"> =>
  need !== null ? "needs-you" : status === "fixed" ? "fixed" : "waiting";

/** The one in the address. Anything unknown is "all". */
export function viewOf(value: string | null): View {
  if (value === "open") return "waiting"; // its old name
  return value === "needs-you" || value === "waiting" || value === "fixed" || value === "drafts" ? value : "all";
}

/** Whether every word of the search is in the text. */
export const hasWords = (text: string, search: string) =>
  search.toLowerCase().split(/\s+/).every((word) => text.toLowerCase().includes(word));

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
const count = (n: number, what: string) => `${WORDS[n] ?? n} ${what}${n === 1 ? "" : "s"}`;

/** The headline: what is on the screen, in one sentence. */
export function headline({
  view,
  searching,
  shown,
  needs,
  total,
}: {
  view: View;
  searching: boolean;
  /** How many the page shows. */
  shown: number;
  /** How many need you, and how many there are, whatever the search. */
  needs: number;
  total: number;
}): string {
  if (view === "drafts") return searching ? `${count(shown, "draft")} found.` : `${count(shown, "draft")}.`;
  if (searching) return `${count(shown, "video")} found.`;
  if (view === "waiting" || view === "fixed") return `${count(shown, "video")} ${view === "fixed" ? "fixed" : "open"}.`;
  if (total === 0 && view === "all") return "Your videos will show up here.";
  return needs === 0 ? "Nothing needs you." : `${count(needs, "video")} ${needs === 1 ? "needs" : "need"} you.`;
}

type Library = { counts: Record<Filter, number>; shown: Bug[] };

/**
 * The counts are for the whole list. The search only narrows down what is shown: every word has to be
 * in the title or in a step. What needs you comes first, then the newest.
 */
export function lookThrough(bugs: Bug[], filter: Filter, search: string): Library {
  const counts = { "needs-you": 0, waiting: 0, fixed: 0, all: bugs.length };
  for (const bug of bugs) counts[groupOf(bug)]++;
  return {
    counts,
    shown: bugs
      .filter((bug) => (filter === "all" || groupOf(bug) === filter) && hasWords([bug.title, ...bug.steps].join("\n"), search))
      .sort((a, b) => Number(b.need !== null) - Number(a.need !== null) || b.createdAt - a.createdAt),
  };
}
