import { test } from "node:test";
import assert from "node:assert/strict";
import { allow } from "../server.js";

test("rate limit allows 40 per window per IP, then resets", () => {
  for (let i = 0; i < 40; i++) assert.ok(allow("1.1.1.1", 0));
  assert.equal(allow("1.1.1.1", 1), false);
  assert.ok(allow("2.2.2.2", 1));
  assert.ok(allow("1.1.1.1", 10 * 60_000 + 1));
});
