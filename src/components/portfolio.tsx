"use client";

import Link from "next/link";
import { compactUsd, usd } from "@/lib/format";
import { useMarket } from "@/lib/market";
import { useStore } from "@/lib/store";
import type { Stock } from "@/lib/universe";
import { Spark } from "./chart";
import { Delta, IndexMark, Tray } from "./ui";

export function Portfolio({ stocks }: { stocks: Stock[] }) {
  const ready = useStore((s) => s.ready);
  const usdc = useStore((s) => s.usdc);
  const held = useStore((s) => s.held);
  const indexes = useStore((s) => s.indexes);
  const { stats } = useMarket(stocks);

  const positions = indexes
    .filter((i) => held[i.id]?.tokens)
    .map((index) => {
      const st = stats(index);
      const h = held[index.id];
      return { index, ...st, value: h.tokens * st.nav, cost: h.cost };
    });
  const created = indexes.filter((i) => i.creator === "you").map((index) => ({ index, ...stats(index) }));
  const invested = positions.reduce((a, p) => a + p.value, 0);
  const cost = positions.reduce((a, p) => a + p.cost, 0);
  const feesPerYear = created.reduce((a, c) => a + (c.assets * c.index.mandate.feeBps) / 10_000, 0);

  if (!ready) return null;

  return (
    <div className="pt-8">
      <p className="text-[14px] font-medium text-ink-3">Portfolio</p>
      <div className="num mt-1 text-[36px] font-semibold leading-none tracking-[-0.02em]">{usd(invested + usdc)}</div>
      <div className="mt-2 flex items-center gap-2 text-[13px]">
        {cost > 0 && <Delta value={invested / cost - 1} className="font-medium" />}
        <span className="text-ink-3">
          {usd(invested)} invested · {usd(usdc)} demo USDC
        </span>
      </div>

      <h2 className="mb-3 mt-10 text-[20px] font-semibold tracking-[-0.01em]">Indexes you hold</h2>
      {positions.length ? (
        <Tray>
          <ul>
            {positions.map(({ index, value, cost, series, weights }) => (
              <li key={index.id} className="border-b border-line last:border-0">
                <Link href={`/i/${index.id}`} className="flex items-center gap-3.5 px-5 py-3.5 transition-colors hover:bg-tray/70">
                  <IndexMark weights={weights} hue={index.hue} size={32} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px] font-medium">{index.name}</div>
                    <div className="text-[13px] text-ink-3">@{index.creator}</div>
                  </div>
                  <Spark values={series.slice(-30)} className="hidden h-8 w-[100px] sm:block" />
                  <div className="w-28 text-right">
                    <div className="num text-[15px] font-medium">{usd(value)}</div>
                    <Delta value={value / cost - 1} className="text-[12px]" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Tray>
      ) : (
        <Empty text="You don't hold an index yet." href="/" cta="Explore indexes" />
      )}

      <div className="mb-3 mt-10 flex items-baseline justify-between gap-4">
        <h2 className="text-[20px] font-semibold tracking-[-0.01em]">Indexes you created</h2>
        {feesPerYear > 0 && (
          <span className="num text-[14px] text-ink-3">Earning about {usd(feesPerYear)} a year</span>
        )}
      </div>
      {created.length ? (
        <Tray>
          <ul>
            {created.map(({ index, assets, weights }) => (
              <li key={index.id} className="border-b border-line last:border-0">
                <Link href={`/i/${index.id}`} className="flex items-center gap-3.5 px-5 py-3.5 transition-colors hover:bg-tray/70">
                  <IndexMark weights={weights} hue={index.hue} size={32} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px] font-medium">{index.name}</div>
                    <div className="text-[13px] text-ink-3">
                      {index.holders.toLocaleString()} {index.holders === 1 ? "holder" : "holders"}
                      {index.pending && <span className="ml-2 font-medium text-down">Needs your approval</span>}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="num text-[15px] font-medium">{compactUsd(assets)}</div>
                    <div className="num text-[12px] text-ink-3">
                      {index.mandate.feeBps ? `${usd((assets * index.mandate.feeBps) / 10_000)} a year` : "No fee"}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Tray>
      ) : (
        <Empty text="Publish an index and earn a fee when others hold it." href="/create" cta="Create index" />
      )}
    </div>
  );
}

function Empty({ text, href, cta }: { text: string; href: string; cta: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border border-line px-5 py-5 text-[15px] text-ink-2">
      {text}
      <Link href={href} className="rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-white">
        {cta}
      </Link>
    </div>
  );
}
