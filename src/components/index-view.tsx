"use client";

import Link from "next/link";
import { useState } from "react";
import { HISTORY_DAYS } from "@/lib/history";
import { compactUsd, pct, usd } from "@/lib/format";
import { shortName, useMarket } from "@/lib/market";
import { useStore, type Index } from "@/lib/store";
import { THEME_LABEL, type Stock } from "@/lib/universe";
import { PriceChart, Spark } from "./chart";
import { BUY_BUTTON, Chip, Delta, IndexMark, Pills, QUIET_BUTTON, StockIcon, Toggle, Tray, WeightBar, sliceColor } from "./ui";

const RANGES = [
  { value: 7, label: "1W" },
  { value: 30, label: "1M" },
  { value: HISTORY_DAYS, label: "3M" },
];

const dayLabel = (daysAgo: number, now: number) =>
  daysAgo === 0
    ? "Today"
    : new Date(now - daysAgo * 86_400_000).toLocaleDateString("en-US", { month: "short", day: "numeric" });

export function IndexView({ id, stocks }: { id: string; stocks: Stock[] }) {
  const ready = useStore((s) => s.ready);
  const index = useStore((s) => s.indexes.find((i) => i.id === id));
  const approve = useStore((s) => s.approve);
  const setAutoTrim = useStore((s) => s.setAutoTrim);
  const market = useMarket(stocks);
  const [range, setRange] = useState(30);
  const [hover, setHover] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [now] = useState(() => Date.now());

  if (!index)
    return ready ? (
      <div className="pt-24 text-center">
        <h1 className="text-2xl font-medium">No index here</h1>
        <Link href="/" className="mt-3 inline-block text-ink-2 underline underline-offset-4">
          Explore indexes
        </Link>
      </div>
    ) : null;

  const { prices, bySymbol } = market;
  const { nav, weights, cashWeight, series, parts, assets } = market.stats(index);
  const m = index.mandate;
  const mine = index.creator === "you";
  const shownRange = series.slice(-Math.min(range, series.length));
  const shown = shownRange[hover ?? shownRange.length - 1];
  const delta = shown / shownRange[0] - 1;
  const ageDays = Math.max(0, Math.round((now - index.createdAt) / 86_400_000));

  return (
    <div className="pb-20 pt-4 lg:pb-0">
      <nav className="mb-5 flex items-center gap-2 text-[13px] font-medium text-ink-3">
        <Link href="/" className="hover:text-ink">
          Explore
        </Link>
        <span aria-hidden>›</span>
        <span className="text-ink">{index.name}</span>
      </nav>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-10">
          {index.pending && (
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] bg-note p-5">
              <div className="min-w-0 max-w-xl">
                <h2 className="text-[15px] font-semibold">
                  {index.pending.breaches.map((b) => `${b.symbol} is at ${pct(b.weight)}`).join(", ")}, over the{" "}
                  {pct(m.maxWeight, 0)} cap
                </h2>
                <p className="mt-1 text-[14px] text-ink-2">
                  {index.pending.blockedBy}, so nothing has been traded.{" "}
                  {mine
                    ? `Approving sells ${index.pending.trades
                        .filter((t) => t.side === "sell")
                        .map((t) => `${usd(t.usd * index.supply)} of ${t.symbol}`)
                        .join(" and ")} and spreads it across the other holdings.`
                    : `Waiting for @${index.creator} to approve the trim.`}
                </p>
              </div>
              {mine && (
                <button
                  type="button"
                  onClick={() => approve(index.id, prices)}
                  className="h-11 shrink-0 rounded-full bg-ink px-5 text-[14px] font-semibold text-white transition-transform active:scale-[0.97]"
                >
                  Approve trim
                </button>
              )}
            </section>
          )}

          <section>
            <div className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3.5">
                <IndexMark weights={weights} hue={index.hue} size={50} />
                <div className="min-w-0">
                  <h1 className="truncate text-[24px] font-semibold tracking-[-0.01em]">{index.name}</h1>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <Chip>@{index.creator}</Chip>
                    {index.themes.map((t) => (
                      <Chip key={t}>{THEME_LABEL[t]}</Chip>
                    ))}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(location.href);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1600);
                }}
                className="h-9 shrink-0 rounded-full border border-line px-3.5 text-[13px] font-semibold transition-colors hover:bg-tray"
              >
                {copied ? "Link copied" : "Share"}
              </button>
            </div>

            <div className="num mt-6 text-[36px] font-semibold leading-none tracking-[-0.02em]">{usd(shown)}</div>
            <div className="mt-2 flex items-center gap-2 text-[13px]">
              <Delta value={delta} className="font-medium" />
              <span className="num font-medium text-ink-2">
                {delta >= 0 ? "+" : "−"}
                {usd(Math.abs(shown - shownRange[0]))}
              </span>
              <span className="text-ink-3">
                {hover == null ? `Past ${RANGES.find((r) => r.value === range)?.label}` : dayLabel(shownRange.length - 1 - hover, now)}
              </span>
            </div>
            <div className="mt-3">
              <PriceChart key={range} values={shownRange} hover={hover} onHover={setHover} />
            </div>
            <div className="mt-3">
              <Pills options={RANGES} value={range} onChange={(v) => { setHover(null); setRange(v); }} />
            </div>
          </section>

          <section>
            <h2 className="text-[20px] font-semibold tracking-[-0.01em]">Stats</h2>
            <dl className="mt-3 grid grid-cols-2 border-t border-line sm:grid-cols-4">
              <Stat k="Assets" v={compactUsd(assets)} />
              <Stat k="Holders" v={index.holders.toLocaleString()} />
              <Stat k="Max per company" v={pct(m.maxWeight, 0)} />
              <Stat k="Cash reserve" v={m.cashFloor ? pct(m.cashFloor, 0) : "None"} />
              <Stat k="Creator fee" v={m.feeBps ? `${m.feeBps / 100}% a year` : "None"} />
              <Stat k="Stocks" v={String(index.positions.length)} />
              <Stat k="Past 3 months" v={<Delta value={series[series.length - 1] / series[0] - 1} />} />
              <Stat k="Published" v={ageDays ? `${ageDays} days ago` : "Today"} />
            </dl>
          </section>

          <section>
            <h2 className="mb-3 text-[20px] font-semibold tracking-[-0.01em]">Holdings</h2>
            <Tray>
              <div className="px-5 pb-2 pt-5">
                <WeightBar parts={parts} cash={cashWeight} hue={index.hue} cap={m.maxWeight} height={12} />
              </div>
              <ul>
                {index.positions.map((p, i) => {
                  const s = bySymbol.get(p.symbol);
                  const over = weights[i] > m.maxWeight + m.tolerance;
                  const q = market.stock(p.symbol);
                  return (
                    <li key={p.symbol} className="flex items-center gap-3.5 border-b border-line px-5 py-3.5 last:border-0">
                      <StockIcon stock={s} size={36} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="truncate text-[15px] font-medium">{s ? shortName(s.name) : p.symbol}</span>
                          <span className="text-[12px] font-medium text-ink-3">{p.symbol}</span>
                        </div>
                        <div className="truncate text-[13px] text-ink-2">{index.reasons[p.symbol]?.why}</div>
                      </div>
                      <Spark values={q.series.slice(-30)} className="hidden h-8 w-[84px] md:block" />
                      <div className="hidden w-20 text-right sm:block">
                        <div className="num text-[14px]">{usd(prices[p.symbol] ?? 0)}</div>
                        <Delta value={q.d1} className="text-[12px]" />
                      </div>
                      <div className="w-[92px] shrink-0 text-right">
                        <div className={`num flex items-center justify-end gap-2 text-[17px] font-semibold ${over ? "text-down" : ""}`}>
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ background: over ? "#ff5000" : sliceColor(index.hue, i, index.positions.length) }}
                          />
                          {pct(weights[i])}
                        </div>
                        <div className="num text-[12px] text-ink-3">
                          {over ? `over ${pct(m.maxWeight, 0)} cap` : `target ${pct(p.target)}`}
                        </div>
                      </div>
                    </li>
                  );
                })}
                {cashWeight > 0.001 && (
                  <li className="flex items-center gap-3.5 px-5 py-3.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-tray text-[15px] font-semibold text-ink-2">$</span>
                    <div className="flex-1 text-[15px] font-medium">Cash</div>
                    <div className="num text-[17px] font-semibold">{pct(cashWeight)}</div>
                  </li>
                )}
              </ul>
            </Tray>
          </section>

          <section>
            <h2 className="text-[20px] font-semibold tracking-[-0.01em]">Rules</h2>
            <p className="mt-1 text-[14px] text-ink-3">Locked when the index was published. Built from: “{index.prompt}”</p>
            <ul className="mt-3 divide-y divide-line border-y border-line text-[15px]">
              <li className="py-3">No company above {pct(m.maxWeight, 0)} of the index.</li>
              {m.cashFloor > 0 && <li className="py-3">At least {pct(m.cashFloor, 0)} kept in cash.</li>}
              <li className="flex items-center justify-between gap-4 py-3">
                <span>
                  {m.autoTrim
                    ? `May trim an over-cap stock without asking, up to ${pct(m.maxAutoTrade, 0)} of the index at a time.`
                    : "Must ask the creator before every trade."}
                </span>
                {mine && <Toggle on={m.autoTrim} onChange={(on) => setAutoTrim(index.id, on, prices)} label="Trim automatically" />}
              </li>
              <li className="py-3">Can never add a stock or send assets elsewhere. Holders can sell at any time.</li>
              <li className="py-3">
                {m.feeBps
                  ? `@${index.creator} earns ${m.feeBps / 100}% a year of what is held, about ${usd((assets * m.feeBps) / 10_000)} a year at today's size.`
                  : "No creator fee."}
              </li>
            </ul>
            {index.flags.some((f) => f.kind !== "excluded") && (
              <div className="mt-4 rounded-[22px] bg-note p-5">
                <h3 className="text-[13px] font-semibold text-down">Asked for, but not possible</h3>
                <ul className="mt-3 space-y-3">
                  {index.flags
                    .filter((f) => f.kind !== "excluded")
                    .map((f) => (
                      <li key={f.title}>
                        <div className="text-[15px] font-medium">{f.title}</div>
                        <div className="text-[14px] text-ink-2">{f.detail}</div>
                      </li>
                    ))}
                </ul>
              </div>
            )}
          </section>

          <section>
            <h2 className="text-[20px] font-semibold tracking-[-0.01em]">Activity</h2>
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {index.log.map((e, i) => (
                <li key={`${e.at}-${i}`} className="flex items-baseline gap-4 py-3 text-[15px]">
                  <span className="num w-14 shrink-0 text-[13px] text-ink-3">
                    {dayLabel(Math.max(0, Math.round((now - e.at) / 86_400_000)), now)}
                  </span>
                  <span className={e.kind === "needs-approval" ? "text-down" : ""}>{e.text}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div id="trade" className="scroll-mt-4 space-y-4 lg:sticky lg:top-6">
          <TradeCard index={index} nav={nav} weights={weights} cashWeight={cashWeight} stocks={stocks} />
          <MarketCard index={index} stocks={stocks} />
        </div>
      </div>

      <a
        href="#trade"
        className="fixed inset-x-5 bottom-4 z-10 grid h-12 place-items-center rounded-full bg-up-line text-[15px] font-semibold text-ink shadow-[0_6px_20px_rgb(0_0_0/0.18)] lg:hidden"
      >
        Buy {index.name}
      </a>
    </div>
  );
}

function Stat({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="border-b border-line py-3.5 pr-4">
      <dt className="text-[13px] text-ink-3">{k}</dt>
      <dd className="num mt-1 text-[16px] font-medium">{v}</dd>
    </div>
  );
}

type Step = "edit" | "review" | "done";

function TradeCard({
  index,
  nav,
  weights,
  cashWeight,
  stocks,
}: {
  index: Index;
  nav: number;
  weights: number[];
  cashWeight: number;
  stocks: Stock[];
}) {
  const usdc = useStore((s) => s.usdc);
  const held = useStore((s) => s.held[index.id]);
  const buy = useStore((s) => s.buy);
  const redeem = useStore((s) => s.redeem);
  const { prices } = useMarket(stocks);
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [amount, setAmount] = useState("1000");
  const [step, setStep] = useState<Step>("edit");

  const value = Math.max(0, Number(amount) || 0);
  const holding = (held?.tokens ?? 0) * nav;
  const limit = side === "buy" ? usdc : holding;
  const tooMuch = value > limit + 0.005;
  const verb = side === "buy" ? "Buy" : "Sell";

  const submit = () => {
    if (side === "buy") buy(index.id, value, prices);
    else redeem(index.id, Math.min(held?.tokens ?? 0, value / nav), prices);
    setStep("done");
  };

  if (step === "done")
    return (
      <Tray>
        <div className="p-6 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-up-line">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
              <path d="M4.5 10.5l3.5 3.5 7.5-8" stroke="#0e0e0f" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <h2 className="mt-4 text-[18px] font-semibold">
            You {side === "buy" ? "bought" : "sold"} {usd(value)} of {index.name}
          </h2>
          <p className="mt-1 text-[14px] text-ink-2">
            {side === "buy"
              ? `One purchase, spread across ${index.positions.length} stocks.`
              : "The cash is back in your balance."}
          </p>
          <Link href="/portfolio" className={`${BUY_BUTTON} mt-5 grid place-items-center`}>
            View portfolio
          </Link>
          <button type="button" onClick={() => setStep("edit")} className={`${QUIET_BUTTON} mt-1`}>
            Done
          </button>
        </div>
      </Tray>
    );

  return (
    <Tray>
      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="truncate text-[17px] font-semibold">
            {step === "review" ? "Review order" : `${verb} ${index.name}`}
          </h2>
          {step === "edit" && holding > 0 && (
            <Pills
              options={[
                { value: "buy", label: "Buy" },
                { value: "sell", label: "Sell" },
              ]}
              value={side}
              onChange={(v) => {
                setSide(v);
                setAmount(v === "sell" ? holding.toFixed(2) : "1000");
              }}
            />
          )}
        </div>

        {step === "edit" ? (
          <>
            <label className="mt-4 flex items-center justify-between gap-3 border-b border-line pb-3">
              <span className="text-[14px] font-medium">Amount</span>
              <span className="flex items-baseline rounded-lg border border-line px-3 py-2 focus-within:border-ink">
                <span className="text-[16px] text-ink-3">$</span>
                <input
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
                  aria-label="Amount in dollars"
                  className="num w-24 bg-transparent text-right text-[16px] font-medium outline-none"
                />
              </span>
            </label>
            <dl className="divide-y divide-line text-[14px]">
              <Row k="Price" v={usd(nav)} />
              <Row k="Est. tokens" v={(value / nav).toFixed(4)} />
            </dl>
            <p className={`mt-3 text-[13px] ${tooMuch ? "text-down" : "text-ink-3"}`}>
              {side === "buy" ? `${usd(usdc)} demo USDC available` : `${usd(holding)} available to sell`}
            </p>
            <button type="button" disabled={!value || tooMuch} onClick={() => setStep("review")} className={`${BUY_BUTTON} mt-4`}>
              Review order
            </button>
          </>
        ) : (
          <>
            <p className="mt-3 text-[14px] text-ink-2">
              {verb} {usd(value)} of {index.name} at {usd(nav)}.{" "}
              {side === "buy" ? "Your money is split like this:" : "These are sold for you:"}
            </p>
            <dl className="mt-3 divide-y divide-line text-[14px]">
              {index.positions.map((p, i) => (
                <Row key={p.symbol} k={p.symbol} v={usd(value * weights[i])} />
              ))}
              {cashWeight > 0.001 && <Row k="Cash" v={usd(value * cashWeight)} />}
              <Row k="Creator fee" v={index.mandate.feeBps ? `${index.mandate.feeBps / 100}% a year` : "None"} />
            </dl>
            <button type="button" onClick={submit} className={`${BUY_BUTTON} mt-4`}>
              {verb} {usd(value)}
            </button>
            <button type="button" onClick={() => setStep("edit")} className={`${QUIET_BUTTON} mt-1`}>
              Edit
            </button>
          </>
        )}
      </div>
      {step === "edit" && holding > 0 && (
        <div className="flex items-center justify-between border-t border-line px-5 py-3.5 text-[14px]">
          <span className="text-ink-3">Your position</span>
          <span className="num font-medium">
            {usd(holding)} <Delta value={held && held.cost ? holding / held.cost - 1 : 0} className="ml-1 text-[12px]" />
          </span>
        </div>
      )}
    </Tray>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="text-ink-3">{k}</dt>
      <dd className="num font-medium">{v}</dd>
    </div>
  );
}

const MOVES = [
  { label: "+15%", factor: 1.15 },
  { label: "+60%", factor: 1.6 },
  { label: "−20%", factor: 0.8 },
];

function MarketCard({ index, stocks }: { index: Index; stocks: Stock[] }) {
  const movePrice = useStore((s) => s.movePrice);
  const resetPrices = useStore((s) => s.resetPrices);
  const moved = useStore((s) => Object.keys(s.shocks).length > 0);
  const [symbol, setSymbol] = useState(index.positions[0]?.symbol ?? "");

  return (
    <div className="rounded-[22px] border border-dashed border-ink/20 p-4">
      <div className="flex items-center justify-between text-[13px] font-medium text-ink-3">
        <span>Demo control: move a stock price</span>
        {moved && (
          <button type="button" onClick={() => resetPrices(stocks)} className="font-semibold text-ink underline underline-offset-4">
            Reset
          </button>
        )}
      </div>
      <div className="mt-3 flex items-center gap-1.5">
        <select
          value={symbol}
          onChange={(e) => setSymbol(e.target.value)}
          aria-label="Stock to move"
          className="h-9 min-w-0 flex-1 rounded-full bg-tray px-3 text-[14px] font-medium outline-none"
        >
          {index.positions.map((p) => (
            <option key={p.symbol}>{p.symbol}</option>
          ))}
        </select>
        {MOVES.map((mv) => (
          <button
            key={mv.label}
            type="button"
            onClick={() => movePrice(symbol, mv.factor, stocks)}
            className="num h-9 rounded-full bg-tray px-3 text-[13px] font-medium transition-colors hover:bg-ink hover:text-white"
          >
            {mv.label}
          </button>
        ))}
      </div>
    </div>
  );
}
