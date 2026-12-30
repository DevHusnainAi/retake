// A coding agent for the checks: a key of its own, and calls over plain HTTP.
// A key is never printed, also not when something fails: no check compares or shows one.
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { admin, BASE, check } from "./cloud.mjs";

export async function makeKey(user, name = "Test agent") {
  const key = `rtk_${randomBytes(32).toString("base64url")}`;
  const key_hash = createHash("sha256").update(key).digest("hex");
  assert.ok(check(await admin.rpc("create_agent_key", { for_owner: user.id, key_name: name, key_hash })));
  return key;
}

export const message = (method, params) => JSON.stringify({ jsonrpc: "2.0", id: 1, method, params });
export const post = (key, body, { headers = {}, url = `${BASE}/mcp`, ...more } = {}) =>
  fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      ...(key && { authorization: `Bearer ${key}` }),
      ...headers,
    },
    body,
    ...more,
  });
export const ping = message("ping");
