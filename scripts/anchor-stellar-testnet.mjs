/**
 * Anchor a bundle hash on Stellar testnet.
 * Friendbot funds a throwaway testnet account for free, so anyone can
 * reproduce a public onchain anchor without spending real money.
 *
 * Usage: node scripts/anchor-stellar-testnet.mjs <bundleHash>
 * The throwaway testnet keypair is cached in .stellar-testnet-keypair.json
 * (gitignored). Never use that keypair for real funds.
 */
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import {
  BASE_FEE,
  Horizon,
  Keypair,
  Memo,
  Networks,
  Operation,
  TransactionBuilder,
} from "@stellar/stellar-sdk";

const keypairPath = new URL("../.stellar-testnet-keypair.json", import.meta.url);
const bundleHash = process.argv[2];
if (!bundleHash || !/^0x[0-9a-fA-F]{64}$/.test(bundleHash)) {
  console.error("Usage: node scripts/anchor-stellar-testnet.mjs <0x + 64 hex bundleHash>");
  process.exit(1);
}

let keypair;
if (existsSync(keypairPath)) {
  const saved = JSON.parse(await readFile(keypairPath, "utf8"));
  keypair = Keypair.fromSecret(saved.secret);
} else {
  keypair = Keypair.random();
  await writeFile(
    keypairPath,
    JSON.stringify({ publicKey: keypair.publicKey(), secret: keypair.secret() }, null, 2)
  );
  console.error(`Generated throwaway testnet keypair: ${keypair.publicKey()}`);
}

const server = new Horizon.Server("https://horizon-testnet.stellar.org");
let account;
try {
  account = await server.loadAccount(keypair.publicKey());
} catch {
  console.error("Funding testnet account via Friendbot…");
  const response = await fetch(
    `https://friendbot.stellar.org/?addr=${encodeURIComponent(keypair.publicKey())}`
  );
  if (!response.ok) {
    throw new Error(`Friendbot failed (${response.status}): ${(await response.text()).slice(0, 200)}`);
  }
  account = await server.loadAccount(keypair.publicKey());
}
console.error(
  `Testnet balance: ${account.balances.find((b) => b.asset_type === "native")?.balance} XLM`
);

const hashBytes = Buffer.from(bundleHash.slice(2), "hex");
const transaction = new TransactionBuilder(account, {
  fee: BASE_FEE,
  networkPassphrase: Networks.TESTNET,
})
  .addOperation(
    Operation.manageData({ name: "verifeed:bundle/v1", value: hashBytes })
  )
  .addMemo(Memo.hash(hashBytes))
  .setTimeout(120)
  .build();
transaction.sign(keypair);

const result = await server.submitTransaction(transaction);
console.log(
  JSON.stringify(
    {
      network: "stellar-testnet",
      bundleHash: bundleHash.toLowerCase(),
      txHash: result.hash,
      signer: keypair.publicKey(),
      explorer: `https://stellar.expert/explorer/testnet/tx/${result.hash}`,
    },
    null,
    2
  )
);
