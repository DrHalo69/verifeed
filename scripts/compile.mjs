import { mkdir, readFile, writeFile } from "node:fs/promises";
import solc from "solc";

const source = await readFile(new URL("../contracts/VeriFeedRegistry.sol", import.meta.url), "utf8");
const input = {
  language: "Solidity",
  sources: { "VeriFeedRegistry.sol": { content: source } },
  settings: {
    optimizer: { enabled: true, runs: 200 },
    outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
  },
};

const output = JSON.parse(solc.compile(JSON.stringify(input)));
const errors = (output.errors ?? []).filter((entry) => entry.severity === "error");
if (errors.length > 0) {
  for (const error of errors) console.error(error.formattedMessage);
  process.exit(1);
}
for (const warning of (output.errors ?? []).filter((entry) => entry.severity === "warning")) {
  console.error(`warning: ${warning.message}`);
}

const contract = output.contracts["VeriFeedRegistry.sol"].VeriFeedRegistry;
const artifact = {
  contractName: "VeriFeedRegistry",
  abi: contract.abi,
  bytecode: `0x${contract.evm.bytecode.object}`,
};
await mkdir(new URL("../artifacts/", import.meta.url), { recursive: true });
await writeFile(
  new URL("../artifacts/VeriFeedRegistry.json", import.meta.url),
  `${JSON.stringify(artifact, null, 2)}\n`
);
console.log(`Compiled VeriFeedRegistry (${artifact.bytecode.length / 2 - 1} bytes of bytecode)`);
console.log("Wrote artifacts/VeriFeedRegistry.json");
