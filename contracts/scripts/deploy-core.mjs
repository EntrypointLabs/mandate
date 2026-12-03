// The testnet deployment, written against a minimal interface so the same steps run on Base Sepolia (deploy.mjs)
// and in the in-process test chain (contracts/test/deploy.test.ts).
//
//   chain.deploy(name, args) -> { address }
//   chain.send(contract, functionName, args)
import { parseUnits } from "viem";

/** `universe`: every stock an index may hold, [{ symbol, price }]. `sample`: the vault to publish first. */
export async function deployAll(chain, sample, universe) {
  const usdc = await chain.deploy("MockUSDC", []);
  const oracle = await chain.deploy("MockOracle", []);
  const swap = await chain.deploy("MockSwap", [usdc.address, oracle.address]);
  await chain.send(usdc, "setMinter", [swap.address, true]);

  const stocks = {};
  for (const { symbol } of universe) {
    const token = await chain.deploy("MockToken", [`${symbol} (Mandate test stock)`, `${symbol}t`, 18]);
    await chain.send(token, "setMinter", [swap.address, true]);
    stocks[symbol] = token.address;
  }
  await chain.send(oracle, "setPrices", [
    universe.map(({ symbol }) => stocks[symbol]), universe.map(({ price }) => parseUnits(String(price), 18)),
  ]);

  const factory = await chain.deploy("MandateFactory", [usdc.address, oracle.address, swap.address]);
  await chain.send(factory, "create", [
    sample.id, `Mandate: ${sample.name}`, sample.symbol,
    sample.holdings.map((h) => stocks[h.symbol]), sample.holdings.map((h) => h.targetBps), sample.rules,
  ]);

  return { usdc: usdc.address, oracle: oracle.address, swap: swap.address, factory: factory.address, stocks };
}
