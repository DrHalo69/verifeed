/**
 * Anchor a bundle hash on Solana devnet via the Memo program.
 * This is the zero-cost public proof path: devnet SOL comes from an airdrop,
 * so anyone can reproduce an onchain anchor without spending real money.
 *
 * Usage: node scripts/anchor-solana-devnet.mjs <bundleHash> [label]
 * The throwaway devnet keypair is cached in .devnet-keypair.json (gitignored).
 * Never use that keypair for real funds.
 */
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  Transaction,
  TransactionInstruction,
  sendAndConfirmTransaction,
} from "@solana/web3.js";

const MEMO_PROGRAM_ID = new PublicKey("MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr");
const keypairPath = new URL("../.devnet-keypair.json", import.meta.url);

const bundleHash = process.argv[2];
const label = process.argv[3] ?? "verifeed";
if (!bundleHash || !/^0x[0-9a-fA-F]{64}$/.test(bundleHash)) {
  console.error("Usage: node scripts/anchor-solana-devnet.mjs <0x + 64 hex bundleHash> [label]");
  process.exit(1);
}

let keypair;
if (existsSync(keypairPath)) {
  keypair = Keypair.fromSecretKey(Uint8Array.from(JSON.parse(await readFile(keypairPath, "utf8"))));
} else {
  keypair = Keypair.generate();
  await writeFile(keypairPath, JSON.stringify(Array.from(keypair.secretKey)));
  console.error(`Generated throwaway devnet keypair: ${keypair.publicKey.toBase58()}`);
}

const connection = new Connection("https://api.devnet.solana.com", "confirmed");
let balance = await connection.getBalance(keypair.publicKey);
if (balance < 0.01 * LAMPORTS_PER_SOL) {
  console.error("Requesting devnet airdrop…");
  const signature = await connection.requestAirdrop(keypair.publicKey, LAMPORTS_PER_SOL);
  const latest = await connection.getLatestBlockhash();
  await connection.confirmTransaction({ signature, ...latest }, "confirmed");
  balance = await connection.getBalance(keypair.publicKey);
}
console.error(`Devnet balance: ${balance / LAMPORTS_PER_SOL} SOL`);

const memo = `${label}:bundle/v1:${bundleHash.toLowerCase()}`;
const transaction = new Transaction().add(
  new TransactionInstruction({
    keys: [{ pubkey: keypair.publicKey, isSigner: true, isWritable: false }],
    programId: MEMO_PROGRAM_ID,
    data: Buffer.from(memo, "utf8"),
  })
);
const signature = await sendAndConfirmTransaction(connection, transaction, [keypair]);
console.log(JSON.stringify({
  network: "solana-devnet",
  memo,
  signature,
  signer: keypair.publicKey.toBase58(),
  explorer: `https://explorer.solana.com/tx/${signature}?cluster=devnet`,
}, null, 2));
