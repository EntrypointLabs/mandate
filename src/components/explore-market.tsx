"use client";

import Link from "next/link";
import { useState } from "react";
import { compactUsd, usd } from "@/lib/format";
import { useMarket } from "@/lib/market";
import type { Index } from "@/lib/index-model";
import { useStore } from "@/lib/store";
import { THEME_LABEL, type Stock, type Theme } from "@/lib/universe";
import { Spark } from "./chart";
import { Delta, IndexMark, Pills, Tray } from "./ui";

type Filter = "all" | Theme;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  ...(["robotics", "ai", "chips", "bigtech", "space", "crypto"] as Theme[]).map((t) => ({
    value: t,
    label: THEME_LABEL[t],
  })),
];

export function ExploreMarket({ stocks, initialIndexes, usePreviewCatalog }: {
  stocks: Stock[];
  initialIndexes: Index[];
  usePreviewCatalog: boolean;
}) {
  const previewIndexes = useStore((state) => usePreviewCatalog && state.ready && !state.error ? state.indexes : undefined);
  const indexes = previewIndexes ?? initialIndexes;
  const { stats } = useMarket(stocks);
  const [filter, setFilter] = useState<Filter>("all");

  const [query, setQuery] = useState("");
  const [source, setSource] = useState<"all" | "community" | "sample">("all");
  const hasCommunity = indexes.some((index) => !index.sample);
  const rows = indexes.map((index) => ({ index, ...stats(index) }));
  const terms = query.toLowerCase().trim().split(/\s+/);
  const shown = rows.filter(({ index }) => {
    if (source !== "all" && Boolean(index.sample) !== (source === "sample")) return false;
    const searchable = [index.name, index.creator, ...index.themes.map((theme) => THEME_LABEL[theme]),
      ...index.positions.map(({ symbol }) => symbol)].join(" ").toLowerCase();
    return (filter === "all" || index.themes.includes(filter)) && terms.every((term) => searchable.includes(term));
  });
  const community = rows.filter((row) => !row.index.sample);
  const latest = community[0];
  const mostHeld = [...community].sort((a, b) => b.index.holders - a.index.holders)[0];
  const sample = rows.find((row) => row.index.id === "robots-at-work") ?? rows.find((row) => row.index.sample);

  return (
    <>
      <section className="mx-auto max-w-lg pb-8 pt-10 text-center sm:pb-10 sm:pt-16" aria-labelledby="explore-title">
        <h1 id="explore-title" className="text-[38px] font-medium leading-tight tracking-[-0.045em] sm:text-[54px]">Indexes on Base</h1>
        <p className="mt-2 text-sm leading-relaxed text-ink-2">See what each basket holds and how it’s performed.</p>
        <div className="relative mt-5">
          <span aria-hidden className="absolute left-4 top-1/2 -translate-y-1/2 text-lg text-ink-3">⌕</span>
          <input type="search" aria-label="Search indexes" placeholder="Search by index, creator or stock"
            value={query} onChange={(event) => setQuery(event.target.value)}
            className="h-12 w-full rounded-full border border-line bg-white pl-10 pr-4 text-sm shadow-[0_2px_10px_rgb(0_0_0/0.03)]" />
        </div>
      </section>

      {(sample || latest) && !query.trim() && (
        <div className="mb-6 grid gap-2 sm:grid-cols-3">
          {latest && <MarketHighlight label="Latest published" row={latest} value={usd(latest.nav)} />}
          {mostHeld && mostHeld.index.holders > 0 && (
            <MarketHighlight label="Most held" row={mostHeld} value={`${mostHeld.index.holders.toLocaleString()} holders`} />
          )}
          {sample && <MarketHighlight label="Sample to try" row={sample} value={usd(sample.nav)} />}
          {!latest && <div className="hidden items-center text-sm leading-relaxed text-ink-2 sm:col-span-2 sm:flex sm:px-4">
            Try a sample basket while the community gets started.
          </div>}
        </div>
      )}

      <section aria-label="Index market">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <Pills options={[
            { value: "all", label: "All indexes" },
            { value: "community", label: "Community" },
            { value: "sample", label: "Samples" },
          ]} value={source} onChange={setSource} />
          <span className="text-xs tabular-nums text-ink-3" aria-live="polite">
            {shown.length} {shown.length === 1 ? "index" : "indexes"}
          </span>
        </div>
        <div className="mb-3">
          <Pills options={FILTERS} value={filter} onChange={setFilter} />
        </div>

        <Tray>
          <div className="grid grid-cols-[minmax(0,1fr)_68px_56px] items-center gap-x-3 border-b border-line bg-tray px-3 sm:px-5 py-2.5 text-[13px] font-medium text-ink-3 lg:grid-cols-[minmax(0,1.6fr)_96px_84px_150px_90px_96px]">
            <span>Index</span>
            <span className="text-right">Price</span>
            <span className="text-right">1D <span className="sr-only">(simulated)</span></span>
            <span className="hidden text-center lg:block">Simulated · 30D</span>
            <span className="hidden text-right lg:block">Holders</span>
            <span className="hidden text-right lg:block">Assets</span>
          </div>
          <ul>
            {shown.map(({ index, nav, d1, series, assets, weights }) => (
              <li key={index.id} className="border-b border-line last:border-0">
                <Link
                  href={`/i/${index.id}`}
                  className="grid grid-cols-[minmax(0,1fr)_68px_56px] items-center gap-x-3 px-3 sm:px-5 py-3.5 transition-colors hover:bg-tray/70 lg:grid-cols-[minmax(0,1.6fr)_96px_84px_150px_90px_96px]"
                >
                  <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                    <IndexMark weights={weights} hue={index.hue} size={30} />
                    <div className="min-w-0">
                      <span className="block break-words text-[14px] font-medium leading-snug sm:text-[15px]">{index.name}</span>
                      <span className="block truncate text-[13px] text-ink-3">{index.sample ? "Mandate sample" : `@${index.creator}`}</span>
                      <span className="block text-[11px] text-ink-3 sm:text-[12px]">{index.positions.slice(0, 3).map((p) => p.symbol).join(" · ")}{index.positions.length > 3 && ` +${index.positions.length - 3}`}</span>
                    </div>
                  </div>
                  <span className="num text-right text-[15px] font-medium">{usd(nav)}</span>
                  <Delta value={d1} className="justify-end text-[14px]" />
                  <Spark values={series.slice(-30)} className="mx-auto hidden h-9 w-[120px] lg:block" />
                  <span className="num hidden text-right text-[14px] text-ink-2 lg:block">
                    {index.holders.toLocaleString()}
                  </span>
                  <span className="num hidden text-right text-[14px] text-ink-2 lg:block">{compactUsd(assets)}</span>
                </Link>
              </li>
            ))}
            {shown.length === 0 && (
              <li className="px-3 sm:px-5 py-10 text-center text-[15px] text-ink-3">
                {source === "community" && !hasCommunity ? "No community indexes yet." : "No indexes match your search."}{" "}
                <Link href="/create" className="font-medium text-ink underline underline-offset-4">
                  Create an index
                </Link>
              </li>
            )}
          </ul>
        </Tray>
        <p className="mt-2 px-3 text-xs text-ink-3">Charts show simulated performance. Holders and assets reflect demo trades.</p>
      </section>
    </>
  );
}

function MarketHighlight({ label, row, value }: {
  label: string;
  row: { index: Index; weights: number[] };
  value: string;
}) {
  return <Tray label={label}>
    <Link href={`/i/${row.index.id}`} className="flex min-w-0 items-center gap-2.5 px-3 py-3 hover:bg-tray">
      <IndexMark weights={row.weights} hue={row.index.hue} size={30} />
      <span className="min-w-0 flex-1 truncate text-sm font-semibold">{row.index.name}</span>
      <span className="num shrink-0 text-xs text-ink-2">{value}</span>
    </Link>
  </Tray>;
}
