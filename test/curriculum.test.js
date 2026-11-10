import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseCurriculum } from "../src/curriculum.js";

test("parses curriculum.md into domains and tiers", () => {
  const d = parseCurriculum(readFileSync(new URL("../curriculum.md", import.meta.url), "utf8"));
  assert.equal(d.length, 11);
  assert.equal(d[0].name, "Core");
  assert.equal(d[2].tiers[0][1], "DNS: lookup path, records, TTL");
  assert.ok(d.every((x) => x.tiers.every((t) => t.length > 0)));
});
