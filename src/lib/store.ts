"use client";

import { create } from "zustand";
import { seedIndexes, type Desk, type Index, type Order } from "./index-model";

export { LAUNCH_PRICE, pricesFrom } from "./index-model";
export type { Index } from "./index-model";

type Action = Record<string, unknown> & { action: string };
type State = Desk & {
  ready: boolean;
  error: string;
  refresh: () => Promise<void>;
  transact: <T extends { order?: Order; index?: Index }>(action: Action) => Promise<T>;
};

const seeds = seedIndexes();
let revision = 0;

export const useStore = create<State>((set, get) => ({
  account: null, usdc: 0, held: {}, orders: [], creator: [], indexes: seeds, ready: false, error: "",
  async refresh() {
    const requestRevision = ++revision;
    try {
      const response = await fetch("/api/desk", { cache: "no-store" });
      if (!response.ok) throw new Error("Couldn’t load your demo account. Refresh to try again.");
      const desk = await response.json() as Desk;
      if (requestRevision === revision) set({ ...desk, ready: true, error: "" });
    } catch (error) {
      if (requestRevision === revision) set({ ready: true, error: error instanceof Error ? error.message : "Couldn’t load the demo." });
    }
  },
  async transact<T extends { order?: Order; index?: Index }>(action: Action) {
    const response = await fetch("/api/desk", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(action),
    });
    const payload = await response.json();
    if (!response.ok) {
      if (response.status === 401 || response.status === 409) await get().refresh();
      throw new Error(payload.error ?? "That action couldn’t be completed.");
    }
    revision++;
    set({ ...payload.desk as Desk, ready: true, error: "" });
    return payload as T;
  },
}));
