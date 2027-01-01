import assert from "node:assert/strict";
import { test } from "node:test";
import { isNew } from "./seen.ts";

const bug = { id: "a", people: [{ name: "Omar", last: 50 }, { name: "Maya", last: 90 }, { name: "Lena", last: null }] };
const says = (seen: object, me: string | undefined = "Maya") => isNew(bug, me, JSON.stringify(seen));

test("a comment is new until the video is opened again", () => {
  assert.equal(says({ since: 10 }), true);
  assert.equal(says({ since: 10, a: 49 }), true);
  assert.equal(says({ since: 10, a: 51 }), false);
  assert.equal(says({ since: 10, b: 99 }), true);
});

test("an own comment is never new, and neither is one from before the first visit", () => {
  assert.equal(says({ since: 60 }), false);
  assert.equal(says({ since: 60 }, "Omar"), true); // the one of Maya
  assert.equal(says({}), false);
});
