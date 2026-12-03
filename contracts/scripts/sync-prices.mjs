// Copies live Coinbase tokenized-stock prices onto the testnet mock oracle, so vault NAVs track the app.
// Run on a schedule (e.g. every 15 minutes) with the deployer key, which owns the mock oracle:
//
//   PRIVATE_KEY=0x... node contracts/scripts/sync-prices.mjs
import { readFileSync } from "node:fs";
import { createPublicClient, createWalletClient, http, parseUnits } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { baseSepolia } from "viem/chains";

const deployment = JSON.parse(readFileSync(new URL("../deployments/84532.json", import.meta.url), "utf8"));
if (!deployment.oracle) throw new Error("Deploy first: contracts/deployments/84532.json has no oracle.");
const transport = http(process.env.BASE_SEPOLIA_RPC_URL ?? "https://sepolia.base.org");
const wallet = createWalletClient({ account: privateKeyToAccount(process.env.PRIVATE_KEY), chain: baseSepolia, transport });
const client = createPublicClient({ chain: baseSepolia, transport });
const { abi } = JSON.parse(readFileSync(new URL("../out/MockOracle.json", import.meta.url), "utf8"));

const response = await fetch("https://api.coinbase.com/v1/tokenized-stocks?page_size=500");
const { tokens } = await response.json();
const live = new Map(tokens.filter((t) => t.nav_price).map((t) => [t.symbol.replace(/c$/, ""), t.nav_price]));
const symbols = Object.keys(deployment.stocks).filter((s) => live.has(s));
const hash = await wallet.writeContract({
  address: deployment.oracle, abi, functionName: "setPrices",
  args: [symbols.map((s) => deployment.stocks[s]), symbols.map((s) => parseUnits(live.get(s).toFixed(8), 18))],
});
await client.waitForTransactionReceipt({ hash });
console.log(`Updated ${symbols.length} prices: ${hash}`);
