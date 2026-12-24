import assert from "node:assert/strict";
import test from "node:test";
import { buildBundle, bundleHash, canonicalJson, verifyBundle } from "../src/bundle.js";

const sources = [
  { title: "Exa for Open Source", url: "https://exa.ai/oss", highlights: ["$1.2M for builders"] },
];

test("canonicalJson is key-order independent", () => {
  assert.equal(canonicalJson({ b: 1, a: { d: 4, c: 3 } }), canonicalJson({ a: { c: 3, d: 4 }, b: 1 }));
});

test("bundle hash is stable and bytes32-shaped", () => {
  const bundle = buildBundle({
    claim: "Exa is giving $1.2M to open-source builders",
    sources,
    verdict: "supported",
    checkedAt: "2026-12-24T12:00:00.000Z",
  });
  const hash = bundleHash(bundle);
  assert.match(hash, /^0x[0-9a-f]{64}$/);
  assert.equal(bundleHash(bundle), hash);
  assert.ok(verifyBundle(bundle, hash));
});

test("tampering with the verdict breaks verification", () => {
  const bundle = buildBundle({
    claim: "Exa is giving $1.2M to open-source builders",
    sources,
    verdict: "supported",
    checkedAt: "2026-12-24T12:00:00.000Z",
  });
  const hash = bundleHash(bundle);
  assert.equal(verifyBundle({ ...bundle, verdict: "refuted" }, hash), false);
});

test("buildBundle rejects bad verdicts and source-less urls", () => {
  assert.throws(() => buildBundle({ claim: "x", sources, verdict: "probably" }));
  assert.throws(() => buildBundle({ claim: "x", sources: [{ title: "no url" }] }));
  assert.throws(() => buildBundle({ claim: "", sources }));
});
