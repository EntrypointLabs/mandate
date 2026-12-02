"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import snapshot from "./stocks.snapshot.json";
import {
  applyProposal,
  buildBasket,
  checkMandate,
  parsePrefs,
  valueOf,
  type Basket,
  type Flag,
  type Mandate,
  type Position,
  type Prices,
  type Proposal,
} from "./engine";
import { pct, slug, usd } from "./format";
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
  log: LogEntry[];
};

export const LAUNCH_PRICE = 100;
const STARTING_USDC = 10_000;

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
  ageDays?: number;
  supply?: number;
}): Index {
  const { basket, prices } = input;
  return {
    id: slug(input.name),
    name: input.name,
    creator: input.creator,
    hue: input.hue ?? hueOf(input.name),
    themes: input.themes,
    holders: input.holders ?? 0,
    createdAt: Date.now() - (input.ageDays ?? 0) * 86_400_000,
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
        at: Date.now() - (input.ageDays ?? 0) * 86_400_000,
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
  { name: "Robots at Work", creator: "mira", hue: 152, prompt: "Robotics, no crypto, max 25% per company, keep 5% in cash", supply: 5120, holders: 214, ageDays: 61 },
  { name: "Compute Stack", creator: "dele", hue: 262, prompt: "AI and chips, max 20% per company", supply: 13400, holders: 892, ageDays: 84 },
  { name: "Quiet Giants", creator: "sana", hue: 212, prompt: "Big tech, no social media, max 20% per company, 10% cash", supply: 2860, holders: 131, ageDays: 40 },
  { name: "Orbit", creator: "kofi", hue: 24, prompt: "Space and AI, max 30% per company, 5% cash", supply: 1975, holders: 77, ageDays: 22 },
  { name: "Seven Wide", creator: "ife", hue: 340, prompt: "Big tech, max 15% per company", supply: 8240, holders: 467, ageDays: 73 },
  { name: "Hard Money", creator: "tunde", hue: 42, prompt: "Crypto companies, max 45% per company, 10% cash", supply: 940, holders: 58, ageDays: 15 },
  { name: "Chips Only", creator: "amara", hue: 190, prompt: "Chips, max 40% per company", supply: 3310, holders: 163, ageDays: 9 },
  { name: "Wheels and Robots", creator: "zainab", hue: 96, prompt: "Electric vehicles and robotics, no crypto, max 30% per company", supply: 610, holders: 29, ageDays: 3 },
];

function seedIndexes(): Index[] {
  const stocks = snapshot as Stock[];
  const prices = pricesFrom(stocks, {});
  return SEEDS.map(({ prompt, ...seed }) => {
    const prefs = parsePrefs(prompt, stocks);
    return draftIndex({
      ...seed,
      prompt,
      themes: prefs.themes,
      basket: buildBasket(prefs, stocks),
      mandate: {
        maxWeight: prefs.maxWeight,
        cashFloor: prefs.cash,
        tolerance: 0.01,
        autoTrim: true,
        maxAutoTrade: 0.1,
        feeBps: 50,
      },
      prices,
    });
  });
}

export type Holding = { tokens: number; cost: number };

type State = {
  /** False until saved state has been read from the browser. */
  ready: boolean;
  usdc: number;
  held: Record<string, Holding>;
  indexes: Index[];
  /** Demo-only price multipliers layered on the live prices. */
  shocks: Record<string, number>;
  publish: (index: Index) => void;
  buy: (id: string, amount: number, prices: Prices) => void;
  redeem: (id: string, tokens: number, prices: Prices) => void;
  movePrice: (symbol: string, factor: number, stocks: Stock[]) => void;
  resetPrices: (stocks: Stock[]) => void;
  approve: (id: string, prices: Prices) => void;
  setAutoTrim: (id: string, on: boolean, prices: Prices) => void;
};

const names = (symbols: string[]) => symbols.join(", ");

function settle(index: Index, prices: Prices): Index {
  const proposal = checkMandate(index.positions, index.cash, prices, index.mandate);
  if (!proposal) return index.pending ? { ...index, pending: null } : index;

  const breached = proposal.breaches
    .map((b) => `${b.symbol} reached ${pct(b.weight)}`)
    .join(", ");
  const cap = pct(index.mandate.maxWeight, 0);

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

const patch = (indexes: Index[], id: string, fn: (i: Index) => Index) =>
  indexes.map((i) => (i.id === id ? fn(i) : i));

export const useStore = create<State>()(
  persist(
    (set) => ({
      ready: false,
      usdc: STARTING_USDC,
      held: {},
      indexes: seedIndexes(),
      shocks: {},

      publish: (index) => set((s) => ({ indexes: [index, ...s.indexes.filter((i) => i.id !== index.id)] })),

      buy: (id, amount, prices) =>
        set((s) => {
          const index = s.indexes.find((i) => i.id === id);
          if (!index || amount <= 0 || amount > s.usdc) return s;
          const { nav } = valueOf(index.positions, index.cash, prices);
          const tokens = amount / nav;
          return {
            usdc: s.usdc - amount,
            held: {
              ...s.held,
              [id]: {
                tokens: (s.held[id]?.tokens ?? 0) + tokens,
                cost: (s.held[id]?.cost ?? 0) + amount,
              },
            },
            indexes: patch(s.indexes, id, (i) => ({
              ...i,
              supply: i.supply + tokens,
              holders: i.holders + (s.held[id]?.tokens ? 0 : 1),
              log: [
                { at: Date.now(), kind: "bought", text: `You bought ${usd(amount)}, split across ${names(i.positions.map((p) => p.symbol))}` },
                ...i.log,
              ],
            })),
          };
        }),

      redeem: (id, tokens, prices) =>
        set((s) => {
          const index = s.indexes.find((i) => i.id === id);
          const have = s.held[id]?.tokens ?? 0;
          if (!index || tokens <= 0 || tokens > have + 1e-9) return s;
          const { nav } = valueOf(index.positions, index.cash, prices);
          const left = Math.max(0, have - tokens);
          const held = { ...s.held };
          if (left < 1e-9) delete held[id];
          else held[id] = { tokens: left, cost: (s.held[id].cost * left) / have };
          return {
            usdc: s.usdc + tokens * nav,
            held,
            indexes: patch(s.indexes, id, (i) => ({
              ...i,
              supply: Math.max(0, i.supply - tokens),
              holders: Math.max(0, i.holders - (left < 1e-9 ? 1 : 0)),
              log: [{ at: Date.now(), kind: "redeemed", text: `You sold ${usd(tokens * nav)} back into the underlying stocks` }, ...i.log],
            })),
          };
        }),

      movePrice: (symbol, factor, stocks) =>
        set((s) => {
          const shocks = { ...s.shocks, [symbol]: (s.shocks[symbol] ?? 1) * factor };
          const prices = pricesFrom(stocks, shocks);
          return { shocks, indexes: s.indexes.map((i) => settle(i, prices)) };
        }),

      resetPrices: (stocks) =>
        set((s) => {
          const prices = pricesFrom(stocks, {});
          return { shocks: {}, indexes: s.indexes.map((i) => settle(i, prices)) };
        }),

      approve: (id, prices) =>
        set((s) => ({
          indexes: patch(s.indexes, id, (i) => {
            const proposal = checkMandate(i.positions, i.cash, prices, i.mandate);
            if (!proposal) return { ...i, pending: null };
            return {
              ...i,
              ...applyProposal(i.positions, i.cash, prices, proposal),
              pending: null,
              log: [
                {
                  at: Date.now(),
                  kind: "approved",
                  text: `The creator approved trimming ${names(proposal.breaches.map((b) => b.symbol))} back to ${pct(i.mandate.maxWeight, 0)}`,
                },
                ...i.log,
              ],
            };
          }),
        })),

      setAutoTrim: (id, on, prices) =>
        set((s) => ({
          indexes: patch(s.indexes, id, (i) =>
            settle({ ...i, mandate: { ...i.mandate, autoTrim: on } }, prices),
          ),
        })),
    }),
    {
      name: "mandate-demo-v2",
      skipHydration: true,
      partialize: ({ usdc, held, indexes, shocks }) => ({ usdc, held, indexes, shocks }),
    },
  ),
);
