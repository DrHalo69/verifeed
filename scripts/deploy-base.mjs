/**
 * Deploy VeriFeedRegistry to Base Sepolia (default) or Base mainnet.
 *
 *   BASE_RPC_URL=https://sepolia.base.org DEPLOYER_PRIVATE_KEY=0x… npm run compile
 *   BASE_RPC_URL=https://sepolia.base.org DEPLOYER_PRIVATE_KEY=0x… node scripts/deploy-base.mjs
 *
 * The deployer key must be a dedicated hot wallet with only gas money on it.
 * Never paste a main wallet key into a terminal, a chat, or a .env you commit.
 */
import { readFile } from "node:fs/promises";
import { createPublicClient, createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { base, baseSepolia } from "viem/chains";

const rpcUrl = process.env.BASE_RPC_URL ?? "https://sepolia.base.org";
const privateKey = process.env.DEPLOYER_PRIVATE_KEY;
if (!privateKey) {
  console.error("Set DEPLOYER_PRIVATE_KEY (dedicated gas-only wallet) and BASE_RPC_URL.");
  process.exit(1);
}
const chain = rpcUrl.includes("sepolia") ? baseSepolia : base;
const account = privateKeyToAccount(privateKey.startsWith("0x") ? privateKey : `0x${privateKey}`);
const artifact = JSON.parse(
  await readFile(new URL("../artifacts/VeriFeedRegistry.json", import.meta.url), "utf8")
);

const wallet = createWalletClient({ account, chain, transport: http(rpcUrl) });
const publicClient = createPublicClient({ chain, transport: http(rpcUrl) });

const hash = await wallet.deployContract({ abi: artifact.abi, bytecode: artifact.bytecode });
console.error(`Deploy tx: ${hash}`);
const receipt = await publicClient.waitForTransactionReceipt({ hash });
console.log(JSON.stringify({
  network: chain.name,
  contractAddress: receipt.contractAddress,
  deployTx: hash,
  deployer: account.address,
}, null, 2));
