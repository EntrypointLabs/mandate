"use client";

import { OnchainPanel } from "./onchain-panel";
import Link from "next/link";
import { useState } from "react";
import { applyProposal, checkMandate, valueOf } from "@/lib/engine";
import { creatorFeeCents, type Order } from "@/lib/index-model";
import { SignInLink } from "./account-form";
import { HISTORY_DAYS } from "@/lib/history";
import { compactUsd, exactPct, pct, usd } from "@/lib/format";
import { shortName, useMarket } from "@/lib/market";
import { useStore, type Index } from "@/lib/store";
import { THEME_LABEL, type Stock } from "@/lib/universe";
import { PriceChart, Spark } from "./chart";
import { BUY_BUTTON, Chip, Delta, IndexMark, Pills, QUIET_BUTTON, StockIcon, Tray, WeightBar, sliceColor } from "./ui";

const RANGES = [
  { value: 7, label: "1W" },
  { value: 30, label: "1M" },
  { value: HISTORY_DAYS, label: "3M" },
];

const dayLabel = (daysAgo: number, now: number) =>
  daysAgo === 0
    ? "Today"
    : new Date(now - daysAgo * 86_400_000).toLocaleDateString("en-US", { month: "short", day: "numeric" });

export function IndexView({ id, shared, stocks }: { id: string; shared: Index | null; stocks: Stock[] }) {
  const ready = useStore((s) => s.ready);
  const saved = useStore((s) => s.indexes.find((i) => i.id === id));
  const index = saved ?? shared;
  const account = useStore((s) => s.account);
  const transact = useStore((s) => s.transact);
  const deskError = useStore((s) => s.error);
  const market = useMarket(stocks);
  const [range, setRange] = useState(30);
  const [hover, setHover] = useState<number | null>(null);
  const [shareLink, setShareLink] = useState("");
  const [shareStatus, setShareStatus] = useState("");
  const [now] = useState(() => Date.now());

  const [operationError, setOperationError] = useState("");
  const [working, setWorking] = useState(false);

  async function simulate(action: "approve" | "move" | "reset", options?: { symbol: string; factor: number }) {
    if (working) return;
    setWorking(true);
    setOperationError("");
    try { await transact({ action, indexId: id, ...options }); }
    catch (cause) { setOperationError(cause instanceof Error ? cause.message : "Try again."); }
    finally { setWorking(false); }
  }

  if (!index)
    return ready ? (
      <div className="pt-24 text-center">
        <h1 className="text-2xl font-medium">{deskError || "No index here"}</h1>
        <Link href="/explore" className="mt-3 inline-block text-ink-2 underline underline-offset-4">
          Explore indexes
        </Link>
      </div>
    ) : <p role="status" className="pt-10 text-sm text-ink-2">Loading index…</p>;

  const { bySymbol } = market;
  const prices = market.pricesFor(index);
  const { nav, weights, cashWeight, series, parts, assets } = market.stats(index);
  const m = index.mandate;
  const mine = !!account && index.ownerId === account.id;
  const topHoldings = [...parts].sort((a, b) => b.weight - a.weight).slice(0, 3);
  const fee = m.feeBps ? `${m.feeBps / 100}% ${index.snapshotPrices ? "per year (archived)" : "per buy"}` : "None";
  const permission = m.autoTrim ? `Auto-trim up to ${pct(m.maxAutoTrade, 0)} per rebalance` : "Creator approval required";
  const proposal = index.pending ? checkMandate(index.positions, index.cash, prices, m) : null;
  const after = proposal ? applyProposal(index.positions, index.cash, prices, proposal) : null;
  const projected = after ? valueOf(after.positions, after.cash, prices) : null;

  const share = async () => {
    try {
      const url = new URL(location.href);
      url.hash = "";
      if (!index.snapshotPrices) url.search = "";
      setShareLink(url.href);
      try {
        await navigator.clipboard.writeText(url.href);
        setShareStatus("Link copied");
      } catch {
        setShareStatus("Copy the link below");
      }
    } catch {
      setShareLink("");
      setShareStatus("Couldn’t create a share link.");
    }
  };
  const shownRange = series.slice(-Math.min(range, series.length));
  const shown = shownRange[hover ?? shownRange.length - 1];
  const delta = shown / shownRange[0] - 1;
  const ageDays = Math.max(0, Math.round((now - index.createdAt) / 86_400_000));

  return (
    <div className="pb-20 pt-4 lg:pb-0">
      <nav className="mb-5 flex items-center gap-2 text-[13px] font-medium text-ink-3">
        <Link href="/explore" className="hover:text-ink">
          Explore
        </Link>
        <span aria-hidden>›</span>
        <span className="text-ink">{index.name}</span>
      </nav>

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-10">
          {proposal && projected && (
            <section className="rounded-2xl border border-down/15 bg-note p-5" aria-label="Rebalance approval">
              <p className="text-xs font-semibold uppercase tracking-wide text-down">Awaiting approval</p>
              <h2 className="mt-1 text-lg font-semibold">
                {proposal.breaches.map((b) => `${b.symbol} at ${pct(b.weight)}`).join(", ")} · {exactPct(m.maxWeight)} cap
              </h2>
              <p className="mt-2 text-sm text-ink-2">{proposal.blockedBy ?? "This trim is awaiting review"}. No trades have run.</p>
              <table className="num mt-4 w-full text-left text-sm">
                <thead className="text-xs text-ink-3">
                  <tr><th scope="col">Allocation</th><th scope="col" className="text-right">Current</th><th scope="col" className="text-right">After trim</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {index.positions.map((p, i) => (
                    <tr key={p.symbol}>
                      <th scope="row" className="py-2 font-medium">{p.symbol}</th>
                      <td className="text-right">{exactPct(weights[i])}</td>
                      <td className="text-right font-semibold">{pct(projected.weights[i])}</td>
                    </tr>
                  ))}
                  <tr><th scope="row" className="py-2 font-medium">Cash</th><td className="text-right">{exactPct(cashWeight)}</td><td className="text-right font-semibold">{pct(projected.cashWeight)}</td></tr>
                </tbody>
              </table>
              <p className="mt-2 text-sm text-ink-2">
                {pct(proposal.turnover)} of the basket would be sold and reallocated within these holdings and cash.
              </p>
              {mine && (
                <button type="button" onClick={() => void simulate("approve")} disabled={working}
                  className="mt-4 h-11 rounded-full bg-ink px-5 text-sm font-semibold text-white">
                  Approve this trim
                </button>
              )}
            </section>
          )}

          <section>
            <div className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3.5">
                <IndexMark weights={weights} hue={index.hue} size={50} />
                <div className="min-w-0">
                  <h1 className="break-words text-[24px] font-semibold tracking-[-0.01em]">{index.name}</h1>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <Chip>{index.snapshotPrices && index.creator === "you" ? "Shared by creator" : `@${index.creator}`}</Chip>
                    {index.themes.map((t) => (
                      <Chip key={t}>{THEME_LABEL[t]}</Chip>
                    ))}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void share()}
                className="h-9 shrink-0 rounded-full border border-line px-3.5 text-[13px] font-semibold transition-colors hover:bg-tray"
              >
                Share
              </button>
            </div>

            {shareStatus && (
              <div className="mt-3 rounded-xl bg-tray p-3 text-sm">
                <p role="status">{shareStatus}</p>
                {shareLink && (
                  <>
                    <p className="mt-1 text-ink-2">{index.snapshotPrices ? "Anyone with this link can view the saved snapshot." : "Anyone with this link can view this index and sign in to trade."}</p>
                    <input aria-label="Share link" readOnly value={shareLink}
                      onFocus={(event) => event.currentTarget.select()}
                      className="mt-2 w-full rounded-lg border border-line bg-white px-2 py-1" />
                  </>
                )}
              </div>
            )}
            {index.snapshotPrices && (
              <p className="mt-3 text-sm font-medium text-ink-2">Shared snapshot · allocations and quotes captured at sharing</p>
            )}
            <div className="num mt-5 text-[36px] font-semibold leading-none tracking-[-0.02em]">{usd(shown)}</div>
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
            <p className="mt-4 break-words text-[15px] leading-relaxed text-ink-2">{index.prompt}</p>
            <dl className="mt-3 grid grid-cols-2 border-t border-line sm:grid-cols-4">
              <Stat k="Top holdings" v={topHoldings.map((p) => p.symbol).join(" · ")} />
              <Stat k="Weight cap" v={exactPct(m.maxWeight)} />
              <Stat k="Rebalancing" v={permission} />
              <Stat k="Creator fee" v={fee} />
            </dl>

            <p className="mt-4 text-xs font-medium text-ink-3">Simulated performance · USD per unit</p>
            <div className="mt-2">
              <PriceChart key={range} values={shownRange} hover={hover} onHover={setHover} height={240} />
            </div>
            <div className="mt-3">
              <Pills options={RANGES} value={range} onChange={(v) => { setHover(null); setRange(v); }} />
            </div>
          </section>

          <section>
            <h2 className="text-[20px] font-semibold tracking-[-0.01em]">Stats</h2>
            <dl className="mt-3 grid grid-cols-2 border-t border-line sm:grid-cols-4">
              {!index.snapshotPrices && <Stat k="Demo assets" v={compactUsd(assets)} />}
              {!index.snapshotPrices && <Stat k="Demo holders" v={index.holders.toLocaleString()} />}
              <Stat k="Cash reserve" v={m.cashFloor ? exactPct(m.cashFloor) : "None"} />
              <Stat k="Stocks" v={String(index.positions.length)} />
              <Stat k="Simulated 3M" v={<Delta value={series[series.length - 1] / series[0] - 1} />} />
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
                  const q = index.snapshotPrices ? null : market.stock(p.symbol, index.priceFactors?.[p.symbol]);
                  return (
                    <li key={p.symbol} className="flex items-center gap-3.5 border-b border-line px-5 py-3.5 last:border-0">
                      <StockIcon stock={s} size={36} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-2">
                          <span className="truncate text-[15px] font-medium">{s ? shortName(s.name) : p.symbol}</span>
                          <span className="text-[12px] font-medium text-ink-3">{p.symbol}</span>
                        </div>
                        <div className="text-[13px] text-ink-2">{index.reasons[p.symbol]?.why}</div>
                      </div>
                      {q && <Spark values={q.series.slice(-30)} className="hidden h-8 w-[84px] md:block" />}
                      <div className="hidden w-20 text-right sm:block">
                        <div className="num text-[14px]">{usd(prices[p.symbol] ?? 0)}</div>
                        {q && <Delta value={q.d1} className="text-[12px]" />}
                      </div>
                      <div className="w-[92px] shrink-0 text-right">
                        <div className={`num flex items-center justify-end gap-2 text-[17px] font-semibold ${over ? "text-down" : ""}`}>
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ background: over ? "#d1373d" : sliceColor(index.hue, i, index.positions.length) }}
                          />
                          {exactPct(weights[i])}
                        </div>
                        <div className="num text-[12px] text-ink-3">
                          {over ? `over ${exactPct(m.maxWeight)} cap` : `target ${exactPct(p.target)}`}
                        </div>
                      </div>
                    </li>
                  );
                })}
                {cashWeight > 0 && (
                  <li className="flex items-center gap-3.5 px-5 py-3.5">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-tray text-[15px] font-semibold text-ink-2">$</span>
                    <div className="flex-1 text-[15px] font-medium">Cash</div>
                    <div className="num text-[17px] font-semibold">{exactPct(cashWeight)}</div>
                  </li>
                )}
              </ul>
            </Tray>
          </section>

          <section>
            <h2 className="text-[20px] font-semibold tracking-[-0.01em]">Rules</h2>
            <p className="mt-1 text-sm text-ink-3">Locked at publication.</p>
            <ul className="mt-3 divide-y divide-line border-y border-line text-[15px]">
              <li className="py-3">Target cap of {exactPct(m.maxWeight)} per company. A trim is triggered after {m.tolerance * 100} percentage point{m.tolerance === 0.01 ? "" : "s"} of drift past the cap.</li>
              {m.cashFloor > 0 && <li className="py-3">At least {exactPct(m.cashFloor)} cash after a rebalance, when proceeds allow.</li>}
              <li className="py-3">{permission}. Rebalances can only trade existing holdings and cash.</li>
              <li className="py-3">Creator fee: {fee}.{!index.snapshotPrices && " Any purchase fee is shown in the order review and credited to the creator."}</li>
            </ul>
            {index.flags.some((f) => f.kind !== "excluded") && (
              <div className="mt-4 rounded-2xl bg-note p-5">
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

          {index.log.length > 0 && <section>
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
          </section>}
        </div>

        <div id="trade" className="scroll-mt-4 space-y-4 lg:sticky lg:top-6">
          <TradeCard index={index} nav={nav} weights={weights} cashWeight={cashWeight} ready={ready && !!saved} />
          <OnchainPanel index={index} mine={mine} />
          {mine && (
            <>
              <Link href="/creator" className="block text-center text-sm font-semibold underline underline-offset-4">View holders and creator earnings</Link>
              <MarketCard index={index} working={working} simulate={simulate} />
            </>
          )}
          {operationError && <p role="alert" className="text-sm text-down">{operationError}</p>}
        </div>
      </div>

      <a
        href="#trade"
        className="fixed inset-x-5 bottom-4 z-10 grid h-12 place-items-center rounded-full bg-brand text-[15px] font-semibold text-white shadow-[0_6px_20px_rgb(0_0_0/0.18)] lg:hidden"
      >
        Trade {index.name}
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

type Review = {
  id: string;
  cents: number;
  price: number;
  fee: number;
  sellAll: boolean;
};

function TradeCard({ index, nav, weights, cashWeight, ready }: {
  index: Index; nav: number; weights: number[]; cashWeight: number; ready: boolean;
}) {
  const account = useStore((s) => s.account);
  const buyingPower = useStore((s) => s.usdc);
  const held = useStore((s) => s.held[index.id]);
  const transact = useStore((s) => s.transact);
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [amount, setAmount] = useState("");
  const [sellAll, setSellAll] = useState(false);
  const [review, setReview] = useState<Review | null>(null);
  const [receipt, setReceipt] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const holding = (held?.tokens ?? 0) * nav;
  const holdingCents = Math.round(holding * 100);
  const validAmount = /^\d+(\.\d{1,2})?$/.test(amount);
  const cents = side === "sell" && sellAll ? holdingCents : validAmount ? Math.round(Number(amount) * 100) : 0;
  const bps = index.ownerId && index.ownerId !== account?.id ? index.mandate.feeBps : 0;
  const fee = side === "buy" ? creatorFeeCents(cents, bps) : 0;
  const over = side === "buy" ? cents + fee > Math.round(buyingPower * 100) : cents > holdingCents;
  const canReview = ready && Number.isSafeInteger(cents) && cents > 0 && Number.isFinite(nav) && nav > 0 && !over;
  const verb = side === "buy" ? "Buy" : "Sell";
  const changedQuote = review !== null && Math.abs(nav / review.price - 1) > 0.005;

  async function submit() {
    if (!review || busy || changedQuote) return;
    setBusy(true); setError("");
    try {
      const { order } = await transact({ action: "trade", order: {
        orderId: review.id, indexId: index.id, side, cents: review.cents, sellAll: review.sellAll, quote: review.price,
      } });
      if (!order) throw new Error("Couldn’t retrieve your order receipt.");
      setReceipt(order);
      setReview(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!account || index.snapshotPrices) return (
    <Tray>
      <div className="p-5">
        <h2 className="text-lg font-semibold">Trade {index.name}</h2>
        <p className="mt-2 text-sm text-ink-2">{index.snapshotPrices ? "This saved snapshot shows the basket at the time it was shared." : "Sign in to buy this index or sell units you own. Demo accounts start with $10,000."}</p>
        {!index.snapshotPrices && <SignInLink next={`/i/${index.id}#trade`} className={`${BUY_BUTTON} mt-4 grid place-items-center`}>Sign in to trade</SignInLink>}
      </div>
    </Tray>
  );

  if (receipt) return (
    <Tray>
      <div className="p-5">
        <p className="text-sm font-semibold text-up">Demo order filled</p>
        <h2 className="mt-1 text-lg font-semibold">{receipt.side === "buy" ? "Bought" : "Sold"} {index.name}</h2>
        <dl className="mt-3 divide-y divide-line text-sm">
          <Row k="Units" v={receipt.units.toFixed(4)} />
          <Row k="Fill price" v={usd(receipt.price)} />
          <Row k="Creator fee" v={usd(receipt.fee)} />
          <Row k={receipt.side === "buy" ? "Total paid" : "Proceeds"} v={usd(receipt.amount + receipt.fee)} />
        </dl>
        <Link href="/portfolio" className={`${BUY_BUTTON} mt-4 grid place-items-center`}>View portfolio</Link>
        <button type="button" onClick={() => { setReceipt(null); setAmount(""); setSide("buy"); setSellAll(false); }} className={QUIET_BUTTON}>Done</button>
      </div>
    </Tray>
  );

  return (
    <Tray>
      <div className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="min-w-0 text-lg font-semibold">{review ? "Review order" : `Trade ${index.name}`}</h2>
          {!review && <Pills options={[{ value: "buy", label: "Buy" }, { value: "sell", label: "Sell" }]}
            value={side} onChange={(next) => { setSide(next); setAmount(""); setSellAll(false); setError(""); }} />}
        </div>
        <p className="mt-2 text-xs text-ink-2">Simulated market order · USD</p>
        {error && <p role="alert" className="mt-3 text-sm text-down">{error}</p>}
        {review ? (
          <>
            <p className="mt-3 text-sm font-medium">{verb} {review.sellAll ? "your full position in" : usd(review.cents / 100) + " of"} {index.name}</p>
            <dl className="mt-2 divide-y divide-line text-sm">
              <Row k="Estimated price per unit" v={usd(review.price)} />
              <Row k="Estimated units" v={(review.sellAll ? held?.tokens ?? 0 : review.cents / 100 / review.price).toFixed(4)} />
              {side === "buy" && <Row k="Creator fee" v={usd(review.fee / 100)} />}
              <Row k={side === "buy" ? "Total debit" : "Estimated proceeds"} v={usd((review.cents + review.fee) / 100)} />
            </dl>
            {side === "buy" && (
              <details className="mt-3 rounded-xl bg-tray p-3 text-sm">
                <summary className="cursor-pointer font-medium">See what you’re buying</summary>
                <dl className="divide-y divide-line">
                  {index.positions.map((position, i) => <Row key={position.symbol} k={position.symbol} v={usd(review.cents / 100 * weights[i])} />)}
                  {cashWeight > 0 && <Row k="Cash" v={usd(review.cents / 100 * cashWeight)} />}
                </dl>
              </details>
            )}
            {changedQuote && <p className="mt-3 text-sm text-down">The quote changed. Edit to review a fresh estimate.</p>}
            <button type="button" disabled={busy || changedQuote} onClick={() => void submit()} className={`${BUY_BUTTON} mt-4`}>
              {busy ? "Placing order…" : `Confirm ${side}`}
            </button>
            <button type="button" disabled={busy} onClick={() => { setReview(null); setError(""); }} className={QUIET_BUTTON}>Edit order</button>
          </>
        ) : side === "sell" && !held ? (
          <p className="mt-4 text-sm text-ink-2">You have no units of this index to sell.</p>
        ) : (
          <>
            <label className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2">
              <span className="text-sm font-medium">Amount in dollars</span>
              <input inputMode="decimal" aria-label="Amount in dollars" maxLength={12}
                value={sellAll ? (holdingCents / 100).toFixed(2) : amount}
                onChange={(event) => { setAmount(event.target.value.replace(/[^\d.]/g, "")); setSellAll(false); }}
                placeholder="0.00" className="num w-24 py-1 text-right text-lg font-semibold" />
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {side === "buy" ? [25, 100, 500, 1000].map((preset) =>
                <button type="button" key={preset} onClick={() => setAmount(String(preset))}
                  className="rounded-full bg-tray px-3 py-1.5 text-xs font-medium">{usd(preset, 0)}</button>
              ) : <button type="button" onClick={() => setSellAll(true)} className="rounded-full bg-tray px-3 py-1.5 text-xs font-semibold">Sell all</button>}
            </div>
            <dl className="mt-2 divide-y divide-line text-sm">
              <Row k={side === "buy" ? "Buying power" : "Position value"} v={usd(side === "buy" ? buyingPower : holding)} />
              <Row k="Price per unit" v={usd(nav)} />
              {side === "buy" && <Row k="Creator fee" v={bps ? `${bps / 100}% per buy` : "None"} />}
            </dl>
            <button type="button" disabled={!canReview} onClick={() => {
              setError("");
              setReview({ id: crypto.randomUUID(), cents, price: nav, fee, sellAll });
            }} className={`${BUY_BUTTON} mt-3`}>Review order</button>
            {over && <p className="mt-2 text-sm text-down">This exceeds your {side === "buy" ? "buying power" : "position value"}.</p>}
          </>
        )}
      </div>
      {!review && held && <div className="border-t border-line px-5 py-3 text-sm">
        <p className="font-semibold">Your position</p>
        <p className="num mt-1 text-ink-2">{held.tokens.toFixed(4)} units · {usd(holding)} <Delta value={held.cost ? holding / held.cost - 1 : 0} /></p>
      </div>}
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

function MarketCard({ index, working, simulate }: {
  index: Index; working: boolean; simulate: (action: "move" | "reset", options?: { symbol: string; factor: number }) => Promise<void>;
}) {
  const moved = Object.keys(index.priceFactors ?? {}).length > 0;
  const [symbol, setSymbol] = useState(index.positions[0]?.symbol ?? "");

  return (
    <div className="rounded-2xl border border-dashed border-ink/20 p-4">
      <div className="flex items-center justify-between text-[13px] font-medium text-ink-3">
        <span>Demo control: move a stock price</span>
        {moved && (
          <button type="button" disabled={working} onClick={() => void simulate("reset")} className="font-semibold text-ink underline underline-offset-4">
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
            disabled={working} onClick={() => void simulate("move", { symbol, factor: mv.factor })}
            className="num h-9 rounded-full bg-tray px-3 text-[13px] font-medium transition-colors hover:bg-ink hover:text-white"
          >
            {mv.label}
          </button>
        ))}
      </div>
    </div>
  );
}
