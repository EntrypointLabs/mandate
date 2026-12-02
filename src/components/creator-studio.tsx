"use client";

import Link from "next/link";
import { usd } from "@/lib/format";
import { useMarket } from "@/lib/market";
import { useStore } from "@/lib/store";
import type { Stock } from "@/lib/universe";
import { SignInLink } from "./account-form";
import { BUY_BUTTON, IndexMark, Tray } from "./ui";

export function CreatorStudio({ stocks }: { stocks: Stock[] }) {
  const { ready, account, creator, indexes, error } = useStore();
  const market = useMarket(stocks);
  if (!ready || error) return <p role="status" className="pt-10">{error || "Loading creator studio…"}</p>;
  const earnings = creator.reduce((total, item) => total + item.earnings, 0);
  const purchases = creator.reduce((total, item) => total + item.purchases, 0);
  const volume = creator.reduce((total, item) => total + item.buyVolume, 0);

  return (
    <section className="pt-8">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Creator studio</h1>
          <p className="mt-2 max-w-xl text-sm text-ink-2">Track who holds your indexes, what they’ve bought, and the demo fees you’ve earned.</p>
        </div>
        {account && <Link href="/create" className="rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-white">Create index</Link>}
      </div>
      {!account ? (
        <SignInLink next="/creator" className="inline-flex rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-white">Sign in to view your studio</SignInLink>
      ) : (
        <>
          <dl className="grid grid-cols-3 gap-2 rounded-[22px] border border-line p-4 sm:gap-6 sm:p-6">
            <Metric label="Fees earned" value={usd(earnings)} />
            <Metric label="Other buyers’ orders" value={String(purchases)} />
            <Metric label="Buy volume" value={usd(volume)} />
          </dl>
          <p className="mt-2 text-xs text-ink-3">Creator fees are credited to your demo buying power as purchases fill.</p>
          <div className="mt-8 space-y-4">
            {creator.length === 0 && (
              <Tray label="Your published indexes">
                <div className="p-5">
                  <h2 className="font-semibold">Publish your first index</h2>
                  <p className="my-3 text-sm text-ink-2">Set an optional purchase fee. Share your index link so other demo accounts can find and buy it.</p>
                  <Link href="/create" className={`${BUY_BUTTON} grid max-w-52 place-items-center`}>Build an index</Link>
                </div>
              </Tray>
            )}
            {creator.map((item) => {
              const index = indexes.find((candidate) => candidate.id === item.indexId);
              if (!index) return null;
              const { weights, assets } = market.stats(index);
              return <Tray key={index.id}>
                <article className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <IndexMark weights={weights} hue={index.hue} />
                    <div className="min-w-0 flex-1">
                      <h2 className="break-words font-semibold">{index.name}</h2>
                      <p className="text-xs text-ink-2">{index.mandate.feeBps / 100}% purchase fee{index.pending ? " · Trim needs approval" : ""}</p>
                    </div>
                    <Link href={`/i/${index.id}`} className="rounded-full border border-line px-3 py-2 text-sm font-medium">View index</Link>
                  </div>
                  <dl className="mt-4 grid grid-cols-3 gap-2 border-y border-line py-3 sm:gap-6">
                    <Metric label="Fees earned" value={usd(item.earnings)} />
                    <Metric label="External holders" value={String(item.holders.length)} />
                    <Metric label="Demo assets" value={usd(assets)} />
                  </dl>
                  <details className="mt-4 text-sm">
                    <summary className="cursor-pointer font-medium">Who holds this index</summary>
                    {item.holders.length ? <ul className="mt-2 divide-y divide-line">
                      {item.holders.map((holder) => <li key={holder.handle} className="flex justify-between gap-3 py-2">
                        <span>@{holder.handle}</span><span className="num">{holder.units.toFixed(4)} units</span>
                      </li>)}
                    </ul> : <p className="mt-2 text-ink-2">As other accounts buy this index, their active positions appear here.</p>}
                  </details>
                  <details className="mt-3 text-sm">
                    <summary className="cursor-pointer font-medium">Recent purchases</summary>
                    {item.recentPurchases.length ? <ul className="mt-2 divide-y divide-line">
                      {item.recentPurchases.map((purchase) => <li key={purchase.id} className="flex flex-wrap justify-between gap-x-3 gap-y-1 py-2">
                        <span>@{purchase.handle} <span className="text-xs text-ink-3">{new Date(purchase.at).toLocaleDateString("en-US")}</span></span>
                        <span className="num">{usd(purchase.amount)} buy · {usd(purchase.fee)} fee</span>
                      </li>)}
                    </ul> : <p className="mt-2 text-ink-2">Purchases by other accounts will appear here.</p>}
                  </details>
                  <p className="mt-4 text-xs text-ink-3">{item.purchases} purchases by other accounts · {usd(item.buyVolume)} total buy volume</p>
                </article>
              </Tray>;
            })}
          </div>
        </>
      )}
    </section>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div>
    <dt className="text-xs text-ink-2">{label}</dt>
    <dd className="num mt-1 break-words text-sm font-semibold sm:text-lg">{value}</dd>
  </div>;
}
