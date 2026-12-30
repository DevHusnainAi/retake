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

const TESTS = {
  "needs-you": (bug: Bug) => bug.need !== null,
  all: () => true,
  open: (bug: Bug) => bug.status !== "fixed",
  fixed: (bug: Bug) => bug.status === "fixed",
};

export type Filter = keyof typeof TESTS;

/** The one in the address. Anything unknown is "all". */
export const filterOf = (value: string | null): Filter =>
  value !== null && Object.hasOwn(TESTS, value) ? (value as Filter) : "all";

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
  const count = (name: Filter) => bugs.filter(TESTS[name]).length;
  return {
    counts: { "needs-you": count("needs-you"), all: count("all"), open: count("open"), fixed: count("fixed") },
    shown: bugs
      .filter((bug) => TESTS[filter](bug) && matches(bug))
      .sort((a, b) => Number(b.need !== null) - Number(a.need !== null) || b.createdAt - a.createdAt),
  };
}
