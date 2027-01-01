import assert from "node:assert/strict";
import { test } from "node:test";
import { addressOf, headline, pageOf, viewOf, lookThrough, type Bug } from "./library-rules.ts";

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
  link: null,
  duration: 5,
  people: [],
  watched: 0,
  manage: true,
  comments: 0,
  latest: [],
  ...more,
});
const bugs = [
  bug("old-claimed", 1, { status: "fix_in", need: "retake" }),
  bug("fixed", 2, { status: "fixed", after: { still: null } }),
  bug("no-result", 3, { need: "result", after: { still: null } }),
  bug("broken", 4, { status: "still_broken", title: "Total is $NaN", steps: ["Add a Mug"] }),
  bug("new", 5),
];
const ids = (...args: Parameters<typeof lookThrough>) => lookThrough(...args).shown.map((b) => b.id);

test("filters, with the newest first", () => {
  assert.deepEqual(ids(bugs, "all", ""), ["new", "broken", "no-result", "fixed", "old-claimed"]);
  assert.deepEqual(ids(bugs, "needs-you", ""), ["no-result", "old-claimed"]);
  assert.deepEqual(ids(bugs, "retaken", ""), ["no-result", "fixed"]);
});

test("the search looks at titles and steps, inside the filter, and leaves the counts alone", () => {
  assert.deepEqual(ids(bugs, "all", " mug  TOTAL "), ["broken"]);
  assert.deepEqual(ids(bugs, "all", "$nan"), ["broken"]);
  assert.deepEqual(ids(bugs, "needs-you", "press pay"), ["no-result", "old-claimed"]);
  assert.deepEqual(ids(bugs, "retaken", "mug"), []);
  assert.deepEqual(lookThrough(bugs, "retaken", "mug").counts, { "needs-you": 2, retaken: 2, all: 5 });
});

test("an unknown filter in the address shows everything", () => {
  assert.equal(viewOf("retaken"), "retaken");
  assert.equal(viewOf("drafts"), "drafts");
  for (const value of [null, "", "toString", "nope", "fixed"]) assert.equal(viewOf(value), "all");
});

test("the headline says what is on the screen", () => {
  const say = (more: Partial<Parameters<typeof headline>[0]>) =>
    headline({ view: "all", searching: false, shown: 12, total: 12, ...more });
  assert.equal(say({}), "12 videos.");
  assert.equal(say({ shown: 0, total: 0 }), "Record your first video.");
  assert.equal(say({ view: "needs-you", shown: 1 }), "One video needs you.");
  assert.equal(say({ view: "needs-you", shown: 0 }), "Nothing needs you.");
  assert.equal(say({ view: "retaken", shown: 2 }), "Two videos recorded again.");
  assert.equal(say({ searching: true, shown: 1 }), "One video found.");
  assert.equal(say({ view: "drafts", shown: 1 }), "One draft.");
});

test("eight on a page, and a page that is not there is the last one", () => {
  const list = Array.from({ length: 17 }, (_, i) => i);
  assert.deepEqual(pageOf(list, null), { page: 1, pages: 3, items: list.slice(0, 8) });
  assert.deepEqual(pageOf(list, "9").items, [16]);
  assert.equal(pageOf(list, "-2").page, 1);
  assert.equal(pageOf([], "3").pages, 1);
});

test("the address holds the filter, the sort, the search and the page", () => {
  assert.equal(addressOf("all", null), "/");
  assert.equal(addressOf("retaken", "w", { sort: "oldest", search: "a b", page: 2 }), "/?in=w&show=retaken&sort=oldest&q=a+b&page=2");
});
