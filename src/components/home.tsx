"use client";

import Link from "next/link";
import { useState } from "react";
import { compactUsd, usd } from "@/lib/format";
import { useMarket } from "@/lib/market";
import { useStore, type Index } from "@/lib/store";
import { THEME_LABEL, type Stock, type Theme } from "@/lib/universe";
import { Spark } from "./chart";
import { EXAMPLE_PROMPTS } from "@/lib/examples";
import { PromptBox } from "./prompt-box";
import { Delta, IndexMark, Pills, Tray } from "./ui";

type Filter = "all" | Theme;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  ...(["robotics", "ai", "chips", "bigtech", "space", "crypto"] as Theme[]).map((t) => ({
    value: t,
    label: THEME_LABEL[t],
  })),
];

export function Home({ stocks }: { stocks: Stock[] }) {
  const indexes = useStore((s) => s.indexes);
  const { stats } = useMarket(stocks);
  const [filter, setFilter] = useState<Filter>("all");

  const rows = indexes.map((index) => ({ index, ...stats(index) }));
  const shown = rows.filter((r) => filter === "all" || r.index.themes.includes(filter));
  const by = <K extends keyof (typeof rows)[number]>(key: K) =>
    [...rows].sort((a, b) => (b[key] as number) - (a[key] as number))[0];
  const newest = [...rows].sort((a, b) => b.index.createdAt - a.index.createdAt)[0];
  const mostHeld = [...rows].sort((a, b) => b.index.holders - a.index.holders)[0];

  return (
    <>
      <section className="mx-auto flex max-w-[560px] flex-col items-center pb-12 pt-12 text-center sm:pt-16">
        <h1 className="text-[40px] font-medium leading-[1.05] tracking-[-0.03em] sm:text-[54px]">
          Indexes on Base
        </h1>
        <div className="mt-8 w-full">
          <PromptBox />
        </div>
        <div className="mt-3 flex w-full flex-wrap justify-center gap-1.5">
          {EXAMPLE_PROMPTS.slice(1).map((p) => (
            <Link
              key={p}
              href={`/create?q=${encodeURIComponent(p)}`}
              className="block max-w-full truncate rounded-full px-3 py-1.5 text-[13px] font-medium text-ink-3 transition-colors hover:bg-tray hover:text-ink"
            >
              {p}
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-3 md:grid-cols-3">
        <Feature label="Biggest gainer (30D)" row={by("d30")} value={<Delta value={by("d30").d30} />} />
        <Feature label="Most held" row={mostHeld} value={`${mostHeld.index.holders.toLocaleString()} holders`} />
        <Feature label="Latest added" row={newest} value={usd(newest.nav)} />
      </div>

      <div className="mb-3 mt-10">
        <Pills size="lg" options={FILTERS} value={filter} onChange={setFilter} />
      </div>

      <Tray>
        <div className="grid grid-cols-[minmax(0,1fr)_84px_72px] items-center gap-x-4 border-b border-line bg-tray px-5 py-2.5 text-[13px] font-medium text-ink-3 md:grid-cols-[minmax(0,1.6fr)_96px_84px_150px_90px_96px]">
          <span>Index</span>
          <span className="text-right">Price</span>
          <span className="text-right">1D</span>
          <span className="hidden text-center md:block">Last 30 days</span>
          <span className="hidden text-right md:block">Holders</span>
          <span className="hidden text-right md:block">Assets</span>
        </div>
        <ul>
          {shown.map(({ index, nav, d1, series, assets, weights }) => (
            <li key={index.id} className="border-b border-line last:border-0">
              <Link
                href={`/i/${index.id}`}
                className="grid grid-cols-[minmax(0,1fr)_84px_72px] items-center gap-x-4 px-5 py-3.5 transition-colors hover:bg-tray/70 md:grid-cols-[minmax(0,1.6fr)_96px_84px_150px_90px_96px]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <IndexMark weights={weights} hue={index.hue} size={30} />
                  <div className="min-w-0">
                    <span className="block truncate text-[15px] font-medium">{index.name}</span>
                    <span className="block truncate text-[13px] text-ink-3">@{index.creator}</span>
                  </div>
                </div>
                <span className="num text-right text-[15px] font-medium">{usd(nav)}</span>
                <Delta value={d1} className="justify-end text-[14px]" />
                <Spark values={series.slice(-30)} className="mx-auto hidden h-9 w-[120px] md:block" />
                <span className="num hidden text-right text-[14px] text-ink-2 md:block">
                  {index.holders.toLocaleString()}
                </span>
                <span className="num hidden text-right text-[14px] text-ink-2 md:block">{compactUsd(assets)}</span>
              </Link>
            </li>
          ))}
          {shown.length === 0 && (
            <li className="px-5 py-10 text-center text-[15px] text-ink-3">
              No index in this theme yet.{" "}
              <Link href="/create" className="font-medium text-ink underline underline-offset-4">
                Create the first one
              </Link>
            </li>
          )}
        </ul>
      </Tray>
    </>
  );
}

function Feature({
  label,
  row,
  value,
}: {
  label: string;
  row: { index: Index; series: number[]; weights: number[] };
  value: React.ReactNode;
}) {
  return (
    <Tray label={label}>
      <Link href={`/i/${row.index.id}`} className="block transition-colors hover:bg-tray/50">
        <Spark values={row.series.slice(-30)} fill className="h-[92px] w-full pt-4" />
        <div className="flex items-center justify-between gap-3 px-4 pb-4 pt-3">
          <span className="flex min-w-0 items-center gap-2.5">
            <IndexMark weights={row.weights} hue={row.index.hue} size={26} />
            <span className="truncate text-[17px] font-medium tracking-[-0.01em]">{row.index.name}</span>
          </span>
          <span className="num shrink-0 text-[15px] font-medium">{value}</span>
        </div>
      </Link>
    </Tray>
  );
}
