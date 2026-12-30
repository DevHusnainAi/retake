import assert from "node:assert/strict";
import test from "node:test";
import { nextPath } from "./next-path.ts";

test("only goes back to a page of this site", () => {
  for (const good of ["/r/Ab_c-1", "/report/8b0c", "/settings"]) assert.equal(nextPath(good), good);
  for (const bad of ["/", "//evil.com", "/\\evil.com", "/r//evil.com", "/r/a/../..", "https://evil.com", "/r/a?x", "/r/a\n", ["/r/a"], undefined]) {
    assert.equal(nextPath(bad), "/");
  }
});
