import { createHash } from "node:crypto";

/** Deterministic JSON: object keys sorted at every depth. */
export function canonicalJson(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  const keys = Object.keys(value).sort();
  return `{${keys
    .map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`)
    .join(",")}}`;
}

/** SHA-256 of the canonical bundle, as a 0x-prefixed bytes32 hex string. */
export function bundleHash(bundle) {
  const digest = createHash("sha256").update(canonicalJson(bundle)).digest("hex");
  return `0x${digest}`;
}

export const VERDICTS = ["unverified", "supported", "mixed", "refuted"];

/**
 * Build the research bundle that gets hashed and anchored.
 * The bundle is the evidence; the chain only stores its hash.
 */
export function buildBundle({ claim, sources, verdict = "unverified", checkedAt }) {
  if (!claim || typeof claim !== "string") throw new Error("claim is required");
  if (!VERDICTS.includes(verdict)) {
    throw new Error(`verdict must be one of: ${VERDICTS.join(", ")}`);
  }
  const cleanSources = (sources ?? []).map((source) => ({
    title: source.title ?? "",
    url: source.url,
    publishedDate: source.publishedDate ?? null,
    highlights: (source.highlights ?? []).slice(0, 3),
  }));
  for (const source of cleanSources) {
    if (!source.url) throw new Error("every source needs a url");
  }
  return {
    schema: "verifeed.bundle/v1",
    claim: claim.trim(),
    verdict,
    checkedAt: checkedAt ?? new Date().toISOString(),
    sources: cleanSources,
  };
}

/** Recompute the hash and compare — the whole verification story in one call. */
export function verifyBundle(bundle, expectedHash) {
  return bundleHash(bundle).toLowerCase() === String(expectedHash).toLowerCase();
}
