import assert from "node:assert/strict";
import { test } from "node:test";
import { filterOf, lookThrough, type Bug } from "./library-rules.ts";

const bug = (id: string, createdAt: number, more: Partial<Bug> = {}): Bug => ({
  id,
  title: `Bug ${id}`,
  steps: ["Open the cart", "Press Pay"],
  status: "open",
  needsYou: false,
  createdAt,
  madeBy: null,
  before: null,
  after: null,
  ...more,
});
const bugs = [
  bug("old-claimed", 1, { status: "fix_in", needsYou: true }),
  bug("fixed", 2, { status: "fixed" }),
  bug("no-result", 3, { needsYou: true }),
  bug("broken", 4, { status: "still_broken", title: "Total is $NaN", steps: ["Add a Mug"] }),
  bug("new", 5),
];
const ids = (...args: Parameters<typeof lookThrough>) => lookThrough(...args).shown.map((b) => b.id);

test("filters, with what needs you first and then the newest", () => {
  assert.deepEqual(ids(bugs, "all", ""), ["no-result", "old-claimed", "new", "broken", "fixed"]);
  assert.deepEqual(ids(bugs, "needs-you", ""), ["no-result", "old-claimed"]);
  assert.deepEqual(ids(bugs, "open", ""), ["no-result", "old-claimed", "new", "broken"]);
  assert.deepEqual(ids(bugs, "fixed", ""), ["fixed"]);
});

test("the search looks at titles and steps, inside the filter, and leaves the counts alone", () => {
  assert.deepEqual(ids(bugs, "all", " mug  TOTAL "), ["broken"]);
  assert.deepEqual(ids(bugs, "all", "$nan"), ["broken"]);
  assert.deepEqual(ids(bugs, "fixed", "press pay"), ["fixed"]);
  assert.deepEqual(ids(bugs, "fixed", "mug"), []);
  assert.deepEqual(lookThrough(bugs, "fixed", "mug").counts, { "needs-you": 2, all: 5, open: 4, fixed: 1 });
});

test("an unknown filter in the address shows everything", () => {
  assert.equal(filterOf("fixed"), "fixed");
  for (const value of [null, "", "toString", "nope"]) assert.equal(filterOf(value), "all");
});
