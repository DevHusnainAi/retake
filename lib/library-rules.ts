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
};

export type Filter = "needs-you" | "waiting" | "fixed" | "all";

/** Every bug is in exactly one group, so these counts add up to "all". */
export const groupOf = ({ need, status }: Pick<Bug, "need" | "status">): Exclude<Filter, "all"> =>
  need !== null ? "needs-you" : status === "fixed" ? "fixed" : "waiting";

/** The one in the address. Anything unknown is "all". */
export function filterOf(value: string | null): Filter {
  if (value === "open") return "waiting"; // its old name
  return value === "needs-you" || value === "waiting" || value === "fixed" ? value : "all";
}

type Library = { counts: Record<Filter, number>; shown: Bug[] };

/**
 * The counts are for the whole list. The search only narrows down what is shown: every word has to be
 * in the title or in a step. What needs you comes first, then the newest.
 */
export function lookThrough(bugs: Bug[], filter: Filter, search: string): Library {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = ({ title, steps }: Bug) => {
    const text = [title, ...steps].join("\n").toLowerCase();
    return words.every((word) => text.includes(word));
  };
  const counts = { "needs-you": 0, waiting: 0, fixed: 0, all: bugs.length };
  for (const bug of bugs) counts[groupOf(bug)]++;
  return {
    counts,
    shown: bugs
      .filter((bug) => (filter === "all" || groupOf(bug) === filter) && matches(bug))
      .sort((a, b) => Number(b.need !== null) - Number(a.need !== null) || b.createdAt - a.createdAt),
  };
}
