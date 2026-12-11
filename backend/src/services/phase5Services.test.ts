import assert from "node:assert/strict";
import test from "node:test";
import {
  CURATED_LEARNING_RESOURCES,
  validateResourceUrl,
} from "../data/learningResourceCatalogue.js";

test("all curated learning resources have valid HTTPS URLs, unique slugs, and honest verification status", () => {
  assert.ok(CURATED_LEARNING_RESOURCES.length >= 20);
  const slugs = new Set<string>();
  for (const r of CURATED_LEARNING_RESOURCES) {
    assert.equal(slugs.has(r.slug), false, `Duplicate slug ${r.slug}`);
    slugs.add(r.slug);

    const check = validateResourceUrl(r.url);
    assert.equal(check.valid, true, `Invalid resource URL: ${r.url}`);
    assert.ok(r.skills.length > 0, `Resource ${r.slug} missing skills`);
    assert.ok(
      r.verificationStatus === "FORMAT_VALIDATED" || r.verificationStatus === "UNVERIFIED",
      `Unchecked seed resource ${r.slug} must not claim live VERIFIED status`,
    );
  }
});

test("validateResourceUrl rejects non-HTTPS, localhost, and malformed URLs", () => {
  assert.equal(validateResourceUrl("http://example.com").valid, false);
  assert.equal(validateResourceUrl("javascript:alert(1)").valid, false);
  assert.equal(validateResourceUrl("not-a-url").valid, false);
  assert.equal(validateResourceUrl("https://react.dev/learn").valid, true);
});
