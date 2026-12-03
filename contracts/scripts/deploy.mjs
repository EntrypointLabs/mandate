// Deploys the testnet mocks, the factory and the sample vault to Base Sepolia, then writes the addresses to
// contracts/deployments/84532.json, which the web app reads.
//
//   PRIVATE_KEY=0x... [BASE_SEPOLIA_RPC_URL=https://sepolia.base.org] node contracts/scripts/deploy.mjs
//
// The key needs a little Base Sepolia ETH for gas. The deployer owns the mock oracle (see sync-prices.mjs).
import { readFileSync, writeFileSync } from "node:fs";
import { createPublicClient, createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { baseSepolia } from "viem/chains";
import { deployAll } from "./deploy-core.mjs";

const key = process.env.PRIVATE_KEY;
if (!key) throw new Error("Set PRIVATE_KEY to a funded Base Sepolia key.");
const transport = http(process.env.BASE_SEPOLIA_RPC_URL ?? "https://sepolia.base.org");
const account = privateKeyToAccount(key);
const wallet = createWalletClient({ account, chain: baseSepolia, transport });
const client = createPublicClient({ chain: baseSepolia, transport });
const artifact = (name) => JSON.parse(readFileSync(new URL(`../out/${name}.json`, import.meta.url), "utf8"));

const chain = {
  async deploy(name, args) {
    const { abi, bytecode } = artifact(name);
    const hash = await wallet.deployContract({ abi, bytecode, args });
    const receipt = await client.waitForTransactionReceipt({ hash });
    console.log(`${name} ${receipt.contractAddress}`);
    return { address: receipt.contractAddress, abi };
  },
  async send(contract, functionName, args) {
    const hash = await wallet.writeContract({ address: contract.address, abi: contract.abi, functionName, args });
    await client.waitForTransactionReceipt({ hash });
  },
};

const sample = JSON.parse(readFileSync(new URL("../deploy/robots-at-work.json", import.meta.url), "utf8"));
const universe = JSON.parse(readFileSync(new URL("../deploy/universe.json", import.meta.url), "utf8"));
const addresses = await deployAll(chain, sample, universe);
const factory = { address: addresses.factory, abi: artifact("MandateFactory").abi };
const { keccak256, toHex } = await import("viem");
const vault = await client.readContract({ ...factory, functionName: "vaultOf", args: [keccak256(toHex(sample.id))] });
const deployment = { chainId: baseSepolia.id, deployedAt: new Date().toISOString(), deployer: account.address, ...addresses, vaults: { [sample.id]: vault } };
writeFileSync(new URL("../deployments/84532.json", import.meta.url), `${JSON.stringify(deployment, null, 2)}\n`);
console.log("Wrote contracts/deployments/84532.json");
