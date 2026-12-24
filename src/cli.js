#!/usr/bin/env node
import { writeFile } from "node:fs/promises";
import { buildBundle, bundleHash, VERDICTS } from "./bundle.js";
import { mockSources, searchExa } from "./exa.js";

function parseArgs(argv) {
  const args = { mock: false, verdict: "unverified", out: null, claimParts: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--mock") args.mock = true;
    else if (arg === "--verdict") args.verdict = argv[++i];
    else if (arg === "--out") args.out = argv[++i];
    else args.claimParts.push(arg);
  }
  args.claim = args.claimParts.join(" ").trim();
  return args;
}

const args = parseArgs(process.argv.slice(2));
if (!args.claim) {
  console.error('Usage: npm run verify -- [--mock] [--verdict supported|mixed|refuted] [--out bundle.json] "your claim"');
  process.exit(1);
}
if (!VERDICTS.includes(args.verdict)) {
  console.error(`--verdict must be one of: ${VERDICTS.join(", ")}`);
  process.exit(1);
}

const sources = args.mock ? mockSources(args.claim) : await searchExa(args.claim);
const bundle = buildBundle({ claim: args.claim, sources, verdict: args.verdict });
const hash = bundleHash(bundle);
const output = { bundle, bundleHash: hash };

if (args.out) {
  await writeFile(args.out, `${JSON.stringify(output, null, 2)}\n`);
  console.error(`Wrote ${args.out}`);
}
console.log(JSON.stringify(output, null, 2));
console.error(`\nAnchor this hash onchain: ${hash}`);
