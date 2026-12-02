import snapshot from "./stocks.snapshot.json";
import {
  applyProposal,
  buildBasket,
  checkMandate,
  parsePrefs,
  type Basket,
  type Flag,
  type Mandate,
  type Position,
  type Prices,
  type Proposal,
} from "./engine";
import { exactPct, pct, slug } from "./format";
import type { Stock, Theme } from "./universe";

export type LogEntry = {
  at: number;
  kind: "published" | "bought" | "redeemed" | "auto" | "approved" | "needs-approval";
  text: string;
};

export type Index = {
  id: string;
  name: string;
  creator: string;
  ownerId?: string;
  sample?: boolean;
  priceFactors?: Prices;
  hue: number;
  themes: Theme[];
  holders: number;
  createdAt: number;
  prompt: string;
  /** Units of each stock, and dollars of cash, backing one index token. */
  positions: Position[];
  cash: number;
  reasons: Record<string, { why: string; shapedBy: string }>;
  flags: Flag[];
  mandate: Mandate;
  supply: number;
  pending: Proposal | null;
  snapshotPrices?: Prices;
  log: LogEntry[];
};

export const LAUNCH_PRICE = 100;
export const STARTING_USDC = 10_000;

export function pricesFrom(stocks: Stock[], shocks: Record<string, number>): Prices {
  const out: Prices = {};
  for (const s of stocks) if (s.price != null) out[s.symbol] = s.price * (shocks[s.symbol] ?? 1);
  return out;
}

export function draftIndex(input: {
  name: string;
  creator: string;
  prompt: string;
  basket: Basket;
  mandate: Mandate;
  prices: Prices;
  themes: Theme[];
  hue?: number;
  holders?: number;
  createdAt?: number;
  supply?: number;
}): Index {
  const { basket, prices } = input;
  const createdAt = input.createdAt ?? Date.now();
  return {
    id: slug(input.name),
    name: input.name,
    creator: input.creator,
    hue: input.hue ?? hueOf(input.name),
    themes: input.themes,
    holders: input.holders ?? 0,
    createdAt,
    prompt: input.prompt,
    positions: basket.holdings.map((h) => ({
      symbol: h.symbol,
      units: (LAUNCH_PRICE * h.weight) / prices[h.symbol],
      target: h.weight,
    })),
    cash: LAUNCH_PRICE * basket.cash,
    reasons: Object.fromEntries(
      basket.holdings.map((h) => [h.symbol, { why: h.why, shapedBy: h.shapedBy }]),
    ),
    flags: basket.flags,
    mandate: input.mandate,
    supply: input.supply ?? 0,
    pending: null,
    log: [
      {
        at: createdAt,
        kind: "published",
        text: `@${input.creator} published this index with its rules locked in`,
      },
    ],
  };
}

function hueOf(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}

const SEEDS = [
  { name: "Robots at Work", hue: 152, prompt: "Robotics, no crypto, max 25% per company, keep 5% in cash" },
  { name: "Compute Stack", hue: 262, prompt: "AI and chips, max 20% per company" },
  { name: "Quiet Giants", hue: 212, prompt: "Big tech, no social media, max 20% per company, 10% cash" },
];

export function seedIndexes(): Index[] {
  const stocks = snapshot as Stock[];
  const prices = pricesFrom(stocks, {});
  return SEEDS.map(({ prompt, ...seed }) => {
    const prefs = parsePrefs(prompt, stocks);
    return { ...draftIndex({
      ...seed,
      creator: "mandate",
      createdAt: Date.UTC(2026, 8, 1),
      prompt,
      themes: prefs.themes,
      basket: buildBasket(prefs, stocks),
      mandate: {
        maxWeight: prefs.maxWeight,
        cashFloor: prefs.cash,
        tolerance: 0.01,
        autoTrim: true,
        maxAutoTrade: 0.1,
        feeBps: 0,
      },
      prices,
    }), sample: true };
  });
}

export function settle(index: Index, prices: Prices): Index {
  if (index.snapshotPrices) return index;
  const proposal = checkMandate(index.positions, index.cash, prices, index.mandate);
  if (!proposal) return index.pending ? { ...index, pending: null } : index;

  const breached = proposal.breaches
    .map((b) => `${b.symbol} reached ${pct(b.weight)}`)
    .join(", ");
  const cap = exactPct(index.mandate.maxWeight);

  if (proposal.allowed) {
    return {
      ...index,
      ...applyProposal(index.positions, index.cash, prices, proposal),
      pending: null,
      log: [
        {
          at: Date.now(),
          kind: "auto",
          text: `${breached}, over the ${cap} cap. Trimmed back to ${cap} automatically, as the rules allow.`,
        },
        ...index.log,
      ],
    };
  }
  if (index.pending) return { ...index, pending: proposal };
  return {
    ...index,
    pending: proposal,
    log: [
      {
        at: Date.now(),
        kind: "needs-approval",
        text: `${breached}, over the ${cap} cap. ${proposal.blockedBy}, so nothing was traded.`,
      },
      ...index.log,
    ],
  };
}


export type Holding = { tokens: number; cost: number };
export type Account = { id: string; handle: string; email: string };
export type Order = {
  id: string; indexId: string; indexName: string; side: "buy" | "sell";
  amount: number; fee: number; units: number; price: number; at: number;
};
export type CreatorIndex = {
  indexId: string; earnings: number; buyVolume: number; purchases: number;
  holders: { handle: string; units: number }[];
  recentPurchases: { id: string; handle: string; amount: number; fee: number; at: number }[];
};
export type Desk = {
  account: Account | null; usdc: number; held: Record<string, Holding>;
  indexes: Index[]; orders: Order[]; creator: CreatorIndex[];
};
export const creatorFeeCents = (amount: number, bps: number) => Math.round(amount * bps / 10_000);
