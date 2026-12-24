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
| `scripts/anchor-stellar-testnet.mjs` | Anchor a hash on Stellar testnet via Friendbot (free, reproducible) |
| `scripts/anchor-solana-devnet.mjs` | Anchor a hash on Solana devnet |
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
node scripts/anchor-stellar-testnet.mjs <bundleHash>

# Demo UI
npm run demo   # http://localhost:4173
```

## Live proof

The first VeriFeed bundle — the claim that Exa is giving $1.2M to open-source
builders, checked against exa.ai/oss — is anchored on Stellar testnet:

- Bundle: [`examples/sample-bundle.json`](examples/sample-bundle.json)
- Bundle hash: `0x283fa1e53e5839b508879b87da5d0bb9a2776cabca19f409a3e02d5ad628f6a2`
- Anchor transaction: [19e7089e…672d8f](https://stellar.expert/explorer/testnet/tx/19e7089e685a44b933b249293fe27ad2b9d3e5798f8526c6c3d19603a3672d8f)
  (the transaction memo hash is exactly the bundle hash)

Re-hash the bundle and compare it with the memo: they match, and neither can
be edited after the fact.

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
- [ ] Social integration: verify claims directly from posts and video descriptions
- [ ] Reputation score from attestation history
- [ ] Base mainnet deployment

## License

MIT
