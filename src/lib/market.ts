"use client";

import { valueOf } from "./engine";
import { change, indexSeries, stockSeries } from "./history";
import { useStore, type Index } from "./store";
import type { Stock } from "./universe";

export function useMarket(stocks: Stock[]) {
  const shocks = useStore((s) => s.shocks);
  const live: Record<string, number> = {};
  const prices: Record<string, number> = {};
  for (const s of stocks) {
    if (s.price == null) continue;
    live[s.symbol] = s.price;
    prices[s.symbol] = s.price * (shocks[s.symbol] ?? 1);
  }
  const bySymbol = new Map(stocks.map((s) => [s.symbol, s]));

  const stats = (index: Index) => {
    const v = valueOf(index.positions, index.cash, prices);
    const series = indexSeries(index.positions, index.cash, live, shocks);
    return {
      ...v,
      series,
      d1: change(series, 1),
      d30: change(series, 30),
      assets: v.nav * index.supply,
      parts: index.positions.map((p, i) => ({ symbol: p.symbol, weight: v.weights[i] })),
    };
  };

  const stock = (symbol: string) => {
    const series = stockSeries(symbol, live[symbol] ?? 0, shocks[symbol] ?? 1);
    return { series, d1: change(series, 1) };
  };

  return { live, prices, shocks, bySymbol, stats, stock };
}

export const shortName = (name: string) =>
  name.replace(/,? (Inc\.?|Corporation|Corp\.?|PBC|Platforms.*|\.com.*|Systems.*|Internet Group.*)$/i, "").replace(/\.com$/i, "");
