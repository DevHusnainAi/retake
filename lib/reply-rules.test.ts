import assert from "node:assert/strict";
import { test } from "node:test";
import { checkReply } from "./reply-rules.ts";

const take = (id: string, kind: "bug" | "retake", times: number[], duration: number) => ({
  id, kind, duration, steps: times.map((t, i) => ({ id: String(i), label: `Step ${i + 1}`, t })),
});
const recordings = [
  take("bug", "bug", [1, 3], 5), // the last step lasts 2 s
  take("first", "retake", [1, 3], 4),
  take("second", "retake", [2, 3], 10), // and here 7 s
];
const good = { name: "Dev", text: "Look here", retake: 2, step: 1, seconds: 6.5 };

test("a reply is pinned to the retake that was open", () => {
  const saved = { name: "Dev", text: "Look here", step: 1 };
  assert.deepEqual(checkReply(good, recordings), { ...saved, retake_id: "second", seconds: 6.5 });
  // Rounding in the browser can end up a little past the end of the step.
  assert.deepEqual(checkReply({ ...good, retake: 1 }, recordings), { ...saved, retake_id: "first", seconds: 2 });
  assert.deepEqual(checkReply({ ...good, retake: null, step: null, seconds: 0 }, recordings), {
    ...saved, retake_id: null, step: null, seconds: 0,
  });
});

test("a reply can be about the whole video", () => {
  const whole = { ...good, step: null, seconds: null };
  const saved = { name: "Dev", text: "Look here", step: null, seconds: null };
  assert.deepEqual(checkReply(whole, recordings), { ...saved, retake_id: "second" });
  assert.deepEqual(checkReply({ ...whole, retake: null }, recordings), { ...saved, retake_id: null });
  for (const more of [{ step: 1 }, { retake: 3 }, { retake: undefined }, { step: undefined }]) {
    assert.equal(typeof checkReply({ ...whole, ...more }, recordings), "string", JSON.stringify(more));
  }
});

test("the text and the name are cleaned, and a member's name cannot be replaced", () => {
  const clean = (more: object, member?: string) => {
    const row = checkReply({ ...good, ...more }, recordings, member);
    assert.ok(typeof row !== "string", String(row));
    return [row.name, row.text];
  };
  assert.deepEqual(clean({ name: " Dev\n", text: "a\u0000b\r\n\tc \u202egnp.exe" }), ["Dev", "a b\nc gnp.exe"]);
  assert.deepEqual(clean({ text: "\n one \n\n\r\n\n two  \t x\n" }), ["Dev", "one\n\ntwo x"]);
  assert.deepEqual(clean({ text: "<b>x</b> 👩‍💻 سلام" }), ["Dev", "<b>x</b> 👩‍💻 سلام"]);
  assert.deepEqual(clean({ name: "Olive" }, "Max"), ["Max", "Look here"]);
  assert.deepEqual(clean({ name: undefined }, "Max"), ["Max", "Look here"]);
});

test("bad replies are refused", () => {
  const bad: unknown[] = [
    null, "text", {},
    { ...good, name: " " }, { ...good, name: "x".repeat(61) }, { ...good, name: ["Dev"] },
    { ...good, text: "\n" }, { ...good, text: "\u200b\u2066" }, { ...good, text: "x".repeat(301) }, { ...good, text: 5 },
    { ...good, retake: 0 }, { ...good, retake: 3 }, { ...good, retake: 1.5 }, { ...good, retake: "1" }, { ...good, retake: undefined },
    { ...good, step: 2 }, { ...good, step: -1 }, { ...good, step: "1" }, { ...good, step: undefined },
    { ...good, seconds: -1 }, { ...good, seconds: NaN }, { ...good, seconds: "1" }, { ...good, seconds: undefined },
  ];
  for (const input of bad) assert.equal(typeof checkReply(input, recordings), "string", JSON.stringify(input));
  assert.equal(typeof checkReply(good, []), "string");
});
