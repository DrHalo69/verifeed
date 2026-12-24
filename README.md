# VeriFeed

**Proof-of-research for AI claims.** Checked before posting — and provable after.

AI news moves fast and gets rewritten faster. VeriFeed lets a researcher:

1. Take a claim (an AI model drop, a viral video, a tool launch).
2. Search the web for primary sources with [Exa](https://exa.ai).
3. Bundle the claim, sources, highlights, verdict, and timestamp into one
   canonical JSON **research bundle**.
4. Anchor the bundle's SHA-256 hash **onchain**.

Anyone who later receives the bundle can re-hash it and check the chain.
Change one word of the verdict or swap one source, and the hash no longer
matches the anchor. The research cannot be quietly rewritten after the fact.

## What's in here

| Path | What it is |
| --- | --- |
| `contracts/VeriFeedRegistry.sol` | EVM registry: anchor a bundle hash, attest support/dispute, tip the researcher |
| `src/bundle.js` | Canonical JSON + SHA-256 bundle hashing (the verification core) |
| `src/exa.js` | Minimal Exa Search client (`POST https://api.exa.ai/search`) |
| `src/cli.js` | CLI: claim in, research bundle + anchor hash out |
| `app/index.html` | Standalone demo UI that builds a bundle in the browser |
| `scripts/compile.mjs` | Compile the contract with solc, write the artifact |
| `scripts/anchor-solana-devnet.mjs` | Anchor a hash on Solana devnet (free, reproducible) |
| `scripts/deploy-base.mjs` | Deploy the registry to Base Sepolia / Base |
| `test/` | Unit tests for hashing and tamper detection |

## Quick start

```bash
npm install
npm test
npm run compile

# Offline demo (mock sources, no key needed)
npm run verify -- --mock --verdict supported 'Exa is giving $1.2M to open-source builders'

# Real research (get a key at https://dashboard.exa.ai/api-keys)
EXA_API_KEY=... npm run verify -- --verdict supported --out bundle.json "your claim here"

# Anchor the printed hash on a public testnet, free
node scripts/anchor-solana-devnet.mjs <bundleHash>

# Demo UI
npm run demo   # http://localhost:4173
```

## Deploying the registry (Base)

```bash
npm run compile
BASE_RPC_URL=https://sepolia.base.org DEPLOYER_PRIVATE_KEY=0x... node scripts/deploy-base.mjs
```

Use a dedicated gas-only wallet for deployment. Never a main wallet, and
never commit a real `.env`.

## Why onchain?

A screenshot of sources proves nothing; it can be edited. A timestamped hash
anchor proves the bundle existed in exactly this form at exactly that time,
and the attest/tip mechanics let a community reward researchers whose work
holds up — and dispute work that doesn't.

## Roadmap

- [ ] Exa deep-search verdicts with cited reasoning in the bundle
- [ ] IPFS/Arweave pinning for bundles, CID stored alongside the hash
- [ ] X integration: auto-anchor every @AIfuturewatch research post
- [ ] Reputation score from attestation history
- [ ] Base mainnet deployment

## License

MIT
