"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { buildBasket, parsePrefs, type Mandate } from "@/lib/engine";
import { change, indexSeries } from "@/lib/history";
import { pct, slug, usd } from "@/lib/format";
import { shortName, useMarket } from "@/lib/market";
import { LAUNCH_PRICE, draftIndex, pricesFrom, useStore } from "@/lib/store";
import { EXCLUSION_LABEL, THEME_LABEL, type Stock } from "@/lib/universe";
import { PriceChart } from "./chart";
import { PromptBox } from "./prompt-box";
import { BUY_BUTTON, Chip, Delta, Pills, QUIET_BUTTON, StockIcon, Toggle, Tray, WeightBar, sliceColor } from "./ui";

const FEES = [0, 25, 50, 100];
const AUTO_LIMITS = [0.05, 0.1, 0.2];
const HUE = 152;

export function Composer({ stocks, query }: { stocks: Stock[]; query: string }) {
  const router = useRouter();
  const publish = useStore((s) => s.publish);
  const indexes = useStore((s) => s.indexes);
  const { live, bySymbol, stock } = useMarket(stocks);

  const prefs = parsePrefs(query, stocks);
  const basket = buildBasket(prefs, stocks);
  const problems = basket.flags.filter((f) => f.kind !== "excluded");
  const applied = basket.flags.filter((f) => f.kind === "excluded");

  const [name, setName] = useState("");
  const [autoTrim, setAutoTrim] = useState(true);
  const [maxAutoTrade, setMaxAutoTrade] = useState(0.1);
  const [feeBps, setFeeBps] = useState(50);
  const [reviewing, setReviewing] = useState(false);
  const [hover, setHover] = useState<number | null>(null);

  const id = slug(name);
  const nameError = id && indexes.some((i) => i.id === id) ? "That name is taken" : null;
  const empty = basket.holdings.length === 0;
  const canReview = !empty && !!id && !nameError;

  const positions = basket.holdings.map((h) => ({
    symbol: h.symbol,
    units: (LAUNCH_PRICE * h.weight) / (live[h.symbol] || 1),
    target: h.weight,
  }));
  const series = indexSeries(positions, LAUNCH_PRICE * basket.cash, live, {});
  const shownValue = series[hover ?? series.length - 1];

  const mandate: Mandate = {
    maxWeight: prefs.maxWeight,
    cashFloor: prefs.cash,
    tolerance: 0.01,
    autoTrim,
    maxAutoTrade,
    feeBps,
  };

  const confirm = () => {
    publish(
      draftIndex({
        name: name.trim(),
        creator: "you",
        hue: HUE,
        themes: prefs.themes,
        prompt: query,
        basket,
        mandate,
        prices: pricesFrom(stocks, {}),
      }),
    );
    router.push(`/i/${id}`);
  };

  return (
    <div className="pt-4">
      <nav className="mb-5 flex items-center gap-2 text-[13px] font-medium text-ink-3">
        <Link href="/" className="hover:text-ink">
          Explore
        </Link>
        <span aria-hidden>›</span>
        <span className="text-ink">New index</span>
      </nav>

      <PromptBox initial={query} />
      <div className="mt-3 flex flex-wrap items-center gap-1.5 px-1">
        <span className="mr-1 text-[13px] text-ink-3">Read as</span>
        {prefs.themes.map((t) => (
          <Chip key={t}>{THEME_LABEL[t]}</Chip>
        ))}
        {prefs.exclusions.map((x) => (
          <Chip key={x}>No {EXCLUSION_LABEL[x]}</Chip>
        ))}
        <Chip>Max {pct(prefs.maxWeight, 0)} per company</Chip>
        <Chip>{prefs.cash > 0 ? `${pct(prefs.cash, 0)} cash` : "No cash reserve"}</Chip>
      </div>

      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="space-y-8">
          {!empty && (
            <section>
              <p className="text-[14px] font-medium text-ink-3">$100 in this basket 90 days ago would be</p>
              <div className="num mt-1 text-[34px] font-semibold tracking-[-0.02em]">
                {usd((shownValue / series[0]) * 100)}
              </div>
              <div className="mt-0.5 flex items-center gap-2 text-[13px]">
                <Delta value={shownValue / series[0] - 1} className="font-medium" />
                <span className="text-ink-3">{hover == null ? "Past 90 days" : `${series.length - 1 - hover} days ago`}</span>
              </div>
              <div className="mt-2">
                <PriceChart values={series} hover={hover} onHover={setHover} height={220} />
              </div>
            </section>
          )}

          <Tray
            label="Your basket"
            aside={
              <span className="num">
                {basket.holdings.length} stocks{basket.cash > 0.001 && ` + ${pct(basket.cash)} cash`}
              </span>
            }
          >
            {!empty && (
              <div className="px-5 pb-2 pt-5">
                <WeightBar parts={basket.holdings} cash={basket.cash} hue={HUE} height={12} />
              </div>
            )}
            <ul>
              {basket.holdings.map((h, i) => {
                const s = bySymbol.get(h.symbol);
                return (
                  <li key={h.symbol} className="flex items-center gap-3.5 border-b border-line px-5 py-3.5 last:border-0">
                    <StockIcon stock={s} size={36} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <span className="truncate text-[15px] font-medium">{s ? shortName(s.name) : h.symbol}</span>
                        <span className="text-[12px] font-medium text-ink-3">{h.symbol}</span>
                      </div>
                      <div className="truncate text-[13px] text-ink-2">{h.why}</div>
                    </div>
                    <div className="hidden w-20 text-right sm:block">
                      <div className="num text-[14px]">{usd(live[h.symbol] ?? 0)}</div>
                      <Delta value={change(stock(h.symbol).series, 1)} className="text-[12px]" />
                    </div>
                    <div className="w-[92px] shrink-0 text-right sm:w-[150px]">
                      <div className="num flex items-center justify-end gap-2 text-[17px] font-semibold">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: sliceColor(HUE, i, basket.holdings.length) }} />
                        {pct(h.weight)}
                      </div>
                      <div className="truncate text-[12px] text-ink-3">{h.shapedBy.replace(/ \(.*\)$/, "")}</div>
                    </div>
                  </li>
                );
              })}
              {basket.cash > 0.001 && (
                <li className="flex items-center gap-3.5 px-5 py-3.5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-tray text-[15px] font-semibold text-ink-2">$</span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-medium">Cash</div>
                    <div className="text-[13px] text-ink-2">Held as USDC, never invested</div>
                  </div>
                  <div className="num text-[17px] font-semibold">{pct(basket.cash)}</div>
                </li>
              )}
            </ul>
          </Tray>

          {problems.length > 0 && (
            <section className="rounded-[22px] bg-note p-5">
              <h2 className="text-[13px] font-semibold text-down">Asked for, but not possible</h2>
              <ul className="mt-3 space-y-3">
                {problems.map((f) => (
                  <li key={f.title}>
                    <div className="text-[15px] font-medium">{f.title}</div>
                    <div className="text-[14px] text-ink-2">{f.detail}</div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {applied.length > 0 && (
            <ul className="space-y-1 px-1 text-[14px] text-ink-2">
              {applied.map((f) => (
                <li key={f.title}>
                  {f.title}. {f.detail}
                </li>
              ))}
            </ul>
          )}
        </div>

        <Tray label={reviewing ? "Review and publish" : "Set the rules"} className="lg:sticky lg:top-6">
          {reviewing ? (
            <div className="p-5">
              <dl className="divide-y divide-line text-[14px]">
                <ReviewRow k="Name" v={name.trim()} />
                <ReviewRow k="Holds" v={basket.holdings.map((h) => h.symbol).join(", ")} />
                <ReviewRow k="Max per company" v={pct(prefs.maxWeight, 0)} />
                <ReviewRow k="Cash reserve" v={prefs.cash > 0 ? pct(prefs.cash, 0) : "None"} />
                <ReviewRow k="Trims on its own" v={autoTrim ? `Yes, up to ${pct(maxAutoTrade, 0)} at a time` : "No, asks you first"} />
                <ReviewRow k="Your fee" v={feeBps ? `${feeBps / 100}% a year` : "None"} />
              </dl>
              <p className="mt-4 text-[13px] leading-relaxed text-ink-3">
                Once published, these rules are locked. The index can never add a stock or send assets
                elsewhere, and holders can sell at any time.
              </p>
              <button type="button" onClick={confirm} className={`${BUY_BUTTON} mt-5`}>
                Publish index
              </button>
              <button type="button" onClick={() => setReviewing(false)} className={`${QUIET_BUTTON} mt-1`}>
                Edit
              </button>
            </div>
          ) : (
            <div className="space-y-5 p-5">
              <label className="block">
                <span className="text-[13px] font-medium text-ink-2">Index name</span>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="GiftED 2027"
                  maxLength={32}
                  className="mt-1.5 w-full rounded-xl border border-line px-3.5 py-2.5 text-[15px] outline-none placeholder:text-ink-3 focus:border-ink"
                />
                {nameError && <span className="mt-1 block text-[13px] text-down">{nameError}</span>}
              </label>

              <div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[14px] font-medium">Trim back to {pct(prefs.maxWeight, 0)} without asking</span>
                  <Toggle on={autoTrim} onChange={setAutoTrim} label="Trim automatically" />
                </div>
                {autoTrim ? (
                  <div className="mt-3 flex items-center justify-between gap-3 text-[13px] text-ink-2">
                    <span>Most it may trade at once</span>
                    <Pills options={AUTO_LIMITS.map((v) => ({ value: v, label: pct(v, 0) }))} value={maxAutoTrade} onChange={setMaxAutoTrade} />
                  </div>
                ) : (
                  <p className="mt-2 text-[13px] text-ink-2">It will ask you every time.</p>
                )}
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-[14px] font-medium">Your fee per year</span>
                <Pills options={FEES.map((v) => ({ value: v, label: v ? `${v / 100}%` : "None" }))} value={feeBps} onChange={setFeeBps} />
              </div>

              <button type="button" onClick={() => setReviewing(true)} disabled={!canReview} className={BUY_BUTTON}>
                Review
              </button>
            </div>
          )}
        </Tray>
      </div>
    </div>
  );
}

function ReviewRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2.5">
      <dt className="shrink-0 text-ink-3">{k}</dt>
      <dd className="text-right font-medium">{v}</dd>
    </div>
  );
}
