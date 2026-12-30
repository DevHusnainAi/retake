import assert from "node:assert/strict";
import { test } from "node:test";
import { viewOf, groupOf, lookThrough, type Bug } from "./library-rules.ts";
import { needOf, statusOf } from "./report-rules.ts";

const bug = (id: string, createdAt: number, more: Partial<Bug> = {}): Bug => ({
  id,
  title: `Bug ${id}`,
  steps: ["Open the cart", "Press Pay"],
  status: "open",
  need: null,
  createdAt,
  madeBy: null,
  before: null,
  after: null,
  ...more,
});
const bugs = [
  bug("old-claimed", 1, { status: "fix_in", need: "retake" }),
  bug("fixed", 2, { status: "fixed" }),
  bug("no-result", 3, { need: "result" }),
  bug("broken", 4, { status: "still_broken", title: "Total is $NaN", steps: ["Add a Mug"] }),
  bug("new", 5),
];
const ids = (...args: Parameters<typeof lookThrough>) => lookThrough(...args).shown.map((b) => b.id);

test("filters, with what needs you first and then the newest", () => {
  assert.deepEqual(ids(bugs, "all", ""), ["no-result", "old-claimed", "new", "broken", "fixed"]);
  assert.deepEqual(ids(bugs, "needs-you", ""), ["no-result", "old-claimed"]);
  assert.deepEqual(ids(bugs, "waiting", ""), ["new", "broken"]);
  assert.deepEqual(ids(bugs, "fixed", ""), ["fixed"]);
});

test("the search looks at titles and steps, inside the filter, and leaves the counts alone", () => {
  assert.deepEqual(ids(bugs, "all", " mug  TOTAL "), ["broken"]);
  assert.deepEqual(ids(bugs, "all", "$nan"), ["broken"]);
  assert.deepEqual(ids(bugs, "fixed", "press pay"), ["fixed"]);
  assert.deepEqual(ids(bugs, "fixed", "mug"), []);
  assert.deepEqual(lookThrough(bugs, "fixed", "mug").counts, { "needs-you": 2, waiting: 2, fixed: 1, all: 5 });
});

test("every state a bug can be in belongs to one group", () => {
  const at = { createdAt: 5, verdict: undefined };
  const retakes = [undefined, at, { ...at, verdict: "still_broken" }, { ...at, verdict: "fixed" }] as const;
  const groups = retakes.map((retake) =>
    [null, 3, 7].map((claimedAt) =>
      groupOf({ status: statusOf(claimedAt, retake), need: needOf(claimedAt, retake) }),
    ),
  );
  // Nobody marked it as fixed, somebody did before the newest retake, and after it.
  assert.deepEqual(groups, [
    ["waiting", "needs-you", "needs-you"], // no retake
    ["needs-you", "needs-you", "needs-you"], // a retake without a result
    ["waiting", "needs-you", "needs-you"], // still broken
    ["fixed", "needs-you", "needs-you"], // fixed
  ]);
});

test("an unknown filter in the address shows everything", () => {
  assert.equal(viewOf("fixed"), "fixed");
  assert.equal(viewOf("open"), "waiting");
  assert.equal(viewOf("drafts"), "drafts");
  for (const value of [null, "", "toString", "nope"]) assert.equal(viewOf(value), "all");
});
