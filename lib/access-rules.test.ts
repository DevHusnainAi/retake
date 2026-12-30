import assert from "node:assert/strict";
import { test } from "node:test";
import { accessTo } from "./access-rules.ts";

const all = { see: true, manage: true };
const watch = { see: true, manage: false };
const nothing = { see: false, manage: false };

test("a private report is only its maker's, whatever workspace they are in", () => {
  const mine = { owner: "ann", workspace_id: null };
  assert.deepEqual(accessTo(mine, { id: "ann", workspaceId: null }), all);
  assert.deepEqual(accessTo(mine, { id: "ann", workspaceId: "w" }), all);
  assert.deepEqual(accessTo(mine, { id: "bob", workspaceId: "w" }), nothing);
  assert.deepEqual(accessTo(mine, { id: "bob", workspaceId: null }), nothing);
});

test("a workspace report is for its members, and only its maker manages it", () => {
  const shared = { owner: "ann", workspace_id: "w" };
  assert.deepEqual(accessTo(shared, { id: "ann", workspaceId: "w" }), all);
  assert.deepEqual(accessTo(shared, { id: "bob", workspaceId: "w" }), watch);
  assert.deepEqual(accessTo(shared, { id: "bob", workspaceId: "other" }), nothing);
  // Removed, also after joining another workspace.
  assert.deepEqual(accessTo(shared, { id: "ann", workspaceId: null }), nothing);
  assert.deepEqual(accessTo(shared, { id: "ann", workspaceId: "other" }), nothing);
});
