import assert from "node:assert/strict";
import { test } from "node:test";
import { checkRecording, isToken, needOf, showsStatus, statusOf } from "./report-rules.ts";

const id = "0b2f6a52-3f0c-4a4e-9d55-0f6f4a1f7a10";
const step = (t: number, label = "Click save") => ({ id: "x", label, t });
const good = {
  id,
  reportId: id,
  kind: "bug",
  title: "  Save does nothing ",
  steps: [step(1), step(2.5)],
  duration: 4,
};

test("a plain video has no status to show, until something happens to it", () => {
  assert.equal(showsStatus("open", 0, false), false);
  assert.equal(showsStatus("open", 2, false), true);
  assert.equal(showsStatus("open", 0, true), true);
  assert.equal(showsStatus("fix_in", 0, false), true);
});

test("a claim wins over an old result, and a result stands until the next claim", () => {
  assert.equal(statusOf(null, undefined), "open");
  assert.equal(statusOf(5, undefined), "fix_in");
  assert.equal(statusOf(5, {}), "fix_in");
  assert.equal(statusOf(null, {}), "open");
  assert.equal(statusOf(null, { verdict: "still_broken" }), "still_broken");
  assert.equal(statusOf(9, { verdict: "still_broken" }), "fix_in");
  assert.equal(statusOf(null, { verdict: "fixed" }), "fixed");
});

test("the maker has to retake a fix, or say what the retake showed", () => {
  assert.equal(needOf(null, undefined), null);
  assert.equal(needOf(5, undefined), "retake");
  assert.equal(needOf(5, { verdict: "still_broken", createdAt: 3 }), "retake");
  assert.equal(needOf(5, { createdAt: 3 }), "retake");
  assert.equal(needOf(5, { createdAt: 7 }), "result");
  assert.equal(needOf(null, { createdAt: 3 }), "result");
  assert.equal(needOf(null, { verdict: "still_broken", createdAt: 3 }), null);
  assert.equal(needOf(null, { verdict: "fixed", createdAt: 3 }), null);
});

test("a good recording comes back trimmed, with nothing extra", () => {
  assert.deepEqual(checkRecording({ ...good, owner: "someone else" }), {
    ...good,
    title: "Save does nothing",
    workspaceId: null,
    steps: [
      { id: "1", label: "Click save", t: 1 },
      { id: "2", label: "Click save", t: 2.5 },
    ],
  });
});

test("bad recordings are refused", () => {
  const bad: unknown[] = [
    null,
    "text",
    { ...good, id: "../../other" },
    { ...good, reportId: undefined },
    { ...good, kind: "other" },
    { ...good, title: " " },
    { ...good, title: "x".repeat(121) },
    { ...good, duration: 0 },
    { ...good, duration: NaN },
    { ...good, duration: "4" },
    { ...good, duration: 3600 },
    { ...good, steps: "none" },
    { ...good, steps: [null] },
    { ...good, steps: [step(1, "")] },
    { ...good, steps: [step(1, "x".repeat(121))] },
    { ...good, steps: [step(2), step(1)] },
    { ...good, steps: [step(-1)] },
    { ...good, steps: [step(4.1)] },
    { ...good, steps: [step(NaN)] },
    { ...good, steps: Array.from({ length: 201 }, () => step(1)) },
  ];
  for (const input of bad) assert.equal(typeof checkRecording(input), "string", JSON.stringify(input));
});

test("only the shape of a real token is looked up", () => {
  assert.ok(isToken("a-_9".repeat(8)));
  for (const token of ["", "short", "a".repeat(33), `${"a".repeat(31)}%`, undefined]) {
    assert.ok(!isToken(token));
  }
});

test("a video needs no steps", () => {
  const checked = checkRecording({ ...good, steps: [] });
  assert.ok(typeof checked !== "string");
  assert.deepEqual(checked.steps, []);
});
