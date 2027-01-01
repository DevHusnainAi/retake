import assert from "node:assert/strict";
import { test } from "node:test";
import { finalSteps, fitSize, formatTime, markStep, stepProblem, videoBitrate } from "./steps.ts";

test("a retake fills its steps in order and cannot be saved until all of them rise", () => {
  let steps = ["Open", "Pay"].map((label) => ({ id: label, label, t: null as number | null }));
  steps = markStep(steps, 3);
  assert.equal(stepProblem(steps)?.index, 1);
  steps = markStep(steps, 1);
  assert.deepEqual(steps.map((s) => s.t), [3, 1]);
  assert.match(stepProblem(steps)?.text ?? "", /after “Open”/);
  assert.equal(stepProblem([steps[0], { ...steps[1], t: 4 }]), null);
  assert.equal(markStep([steps[0]], 9)[0].t, 3);
  const open = [steps[0], { ...steps[1], t: null }];
  assert.equal(markStep(open, 3.05), open, "a double click counts twice");
  assert.deepEqual(finalSteps([steps[0], { id: "2", label: " ", t: 4 }]).map((s) => [s.label, s.t]), [["Open", 3], ["Step 2", 4]]);
});

test("sizes are even, inside 1080p and never bigger than the source", () => {
  assert.deepEqual(fitSize(2560, 1440), { width: 1920, height: 1080 });
  assert.deepEqual(fitSize(1281, 721), { width: 1280, height: 720 });
  assert.deepEqual(fitSize(1000, 3000), { width: 360, height: 1080 });
});

test("the bitrate keeps five minutes inside 45 MB", () => {
  assert.equal(videoBitrate(10), 3_000_000);
  assert.ok(((videoBitrate(300) + 128_000) * 300) / 8 <= 45_000_000);
});

test("time never rounds up", () => {
  assert.equal(formatTime(59.99), "0:59");
  assert.equal(formatTime(83.46, true), "1:23.4");
});
