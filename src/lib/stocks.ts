import { cacheLife } from "next/cache";
import snapshot from "./stocks.snapshot.json";
import type { Stock } from "./universe";

type ApiToken = {
  symbol: string;
  name: string;
  contract_address: string;
  nav_price?: number;
  icon_url?: string;
};

/** Live Coinbase prices, refreshed about once a minute. Falls back to the bundled snapshot if the API is unreachable. */
export async function getStocks(): Promise<Stock[]> {
  "use cache";
  cacheLife("minutes");
  try {
    const res = await fetch("https://api.coinbase.com/v1/tokenized-stocks?page_size=500", { signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(String(res.status));
    const { tokens } = (await res.json()) as { tokens: ApiToken[] };
    return tokens.map((t) => ({
      symbol: t.symbol.replace(/c$/, ""),
      token: t.symbol,
      name: t.name,
      address: t.contract_address,
      price: t.nav_price ?? null,
      icon: t.icon_url ?? null,
    }));
  } catch {
    return snapshot as Stock[];
  }
}
