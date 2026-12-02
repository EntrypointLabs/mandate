import Image from "next/image";
import Link from "next/link";
import { exactPct, usd } from "@/lib/format";
import { indexSeries } from "@/lib/history";
import { creatorFeeCents, pricesFrom, type Index } from "@/lib/index-model";
import type { Stock } from "@/lib/universe";
import { Spark } from "./chart";
import { IndexMark, StockIcon, WeightBar } from "./ui";

function LandingLink({ href, children, variant = "dark" }: {
  href: string;
  children: React.ReactNode;
  variant?: "dark" | "lime";
}) {
  return <Link href={href} className={`landing-link landing-link--${variant}`}>
    {children}<span aria-hidden="true">↗</span>
  </Link>;
}

export function LandingHero() {
  return (
    <section className="landing-hero" aria-labelledby="landing-title">
      <div className="landing-inner landing-hero-grid">
        <div className="landing-hero-copy">
          <p className="landing-kicker landing-network">
            Stock indexes on <Image src="/brand/base-square.svg" alt="" width={15} height={15} unoptimized /> Base
          </p>
          <h1 id="landing-title" className="landing-title">Stocks are taking<br className="landing-title-break" /> a new shape.</h1>
          <p className="landing-intro">Pick the stocks you believe in and turn them into an index. Share it with a link so others can buy or sell the whole basket in one order.</p>
          <div className="landing-actions">
            <LandingLink href="/create">Build your index</LandingLink>
            <Link href="/explore" className="landing-link landing-link--outline">Explore indexes <span aria-hidden="true">↗</span></Link>
          </div>
          <p className="landing-demo">Try it with $10,000 in demo buying power.</p>
        </div>
        <div className="landing-hero-art">
          <Image src="/landing/stock-basket.webp" alt="" fill sizes="(min-width: 900px) 55vw, 92vw" preload className="object-contain" />
        </div>
      </div>
    </section>
  );
}

export function LandingBuild({ sample, stocks }: {
  sample: Index;
  stocks: Stock[];
}) {
  const visible = sample.positions.slice(0, 3);
  const bySymbol = new Map(stocks.map((stock) => [stock.symbol, stock]));

  return (
    <section className="landing-scene landing-build" aria-labelledby="landing-build-title">
      <div className="landing-inner landing-chapter landing-build-chapter">
        <div className="landing-chapter-title">
          <h2 id="landing-build-title" className="landing-heading">Start with the stocks you’d own.</h2>
        </div>
        <div className="landing-basket-stage landing-object">
          <div aria-hidden="true" className="landing-basket-shadow" />
          <div aria-hidden="true" className="landing-stock-ticket landing-stock-ticket--first">{visible[0]?.symbol}</div>
          <div aria-hidden="true" className="landing-stock-ticket landing-stock-ticket--last">{visible[1]?.symbol}</div>
          <Link className="landing-basket" href={`/i/${sample.id}`}>
            <div className="landing-basket-top">
              <IndexMark weights={sample.positions.map((position) => position.target)} hue={sample.hue} size={44} />
              <span><strong>{sample.name}</strong><small>Example index</small></span>
              <span aria-hidden="true" className="landing-basket-arrow">↗</span>
            </div>
            <WeightBar parts={sample.positions.map((position) => ({ symbol: position.symbol, weight: position.target }))}
              cash={sample.cash / 100} hue={sample.hue} height={9} />
            <ul className="landing-basket-rows">
              {visible.map((position) => (
                <li key={position.symbol}>
                  <StockIcon stock={bySymbol.get(position.symbol)} size={27} />
                  <span>{position.symbol}</span><strong>{exactPct(position.target)}</strong>
                </li>
              ))}
              {sample.positions.length > visible.length && <li className="landing-basket-more">
                <span>+{sample.positions.length - visible.length} more stocks</span>
                <strong>{exactPct(sample.positions.slice(visible.length).reduce((total, p) => total + p.target, 0))}</strong>
              </li>}
              {sample.cash > 0 && <li className="landing-basket-more"><span>Cash reserve</span><strong>{exactPct(sample.cash / 100)}</strong></li>}
            </ul>
          </Link>
        </div>
        <div className="landing-chapter-copy">
          <p>Pick your companies and set their weights, or describe the basket you want. You decide how much to keep in cash and when it can rebalance.</p>
          <LandingLink href="/create">Build your basket</LandingLink>
        </div>
      </div>
    </section>
  );
}

export function LandingTrade({ sample, stocks }: { sample: Index; stocks: Stock[] }) {
  const series = indexSeries(sample.positions, sample.cash, sample.snapshotPrices ?? pricesFrom(stocks, {}),
    sample.snapshotPrices ? {} : sample.priceFactors ?? {}).slice(-30);

  return (
    <section id="market" className="landing-scene landing-trade" aria-labelledby="landing-trade-title">
      <div className="landing-inner landing-chapter">
        <div className="landing-chapter-title">
          <h2 id="landing-trade-title" className="landing-heading">One trade. The whole basket.</h2>
        </div>
        <div className="landing-chart-stage landing-object">
          <Link href={`/i/${sample.id}`} className="landing-chart-card">
            <div className="landing-chart-head">
              <span><strong>{sample.name}</strong><small>Sample index</small></span>
              <span aria-hidden="true">↗</span>
            </div>
            <p className="landing-chart-value num">{usd(series.at(-1) ?? 0)}</p>
            <p className="landing-chart-caption">30-day simulated performance</p>
            <Spark values={series} width={300} height={110} fill className="landing-chart-spark" />
            <span className="landing-chart-cta">View index</span>
          </Link>
        </div>
        <div className="landing-chapter-copy">
          <p>See what an index holds, how it’s performed, and what it costs. Then buy or sell the basket in a single demo order.</p>
          <LandingLink href="/explore">Explore indexes</LandingLink>
        </div>
      </div>
    </section>
  );
}

export function LandingShare() {
  const purchase = 1_000;
  const percent = 0.5;
  const fee = creatorFeeCents(purchase * 100, percent * 100) / 100;

  return (
    <section className="landing-scene landing-share" aria-labelledby="landing-share-title">
      <div className="landing-inner landing-chapter">
        <div className="landing-chapter-title">
          <h2 id="landing-share-title" className="landing-heading">Share your index. Earn when people buy.</h2>
        </div>
        <div className="landing-fee-stage landing-object">
          <div className="landing-fee" aria-label="Example purchase and creator fee">
            <p>Example purchase</p>
            <p className="landing-fee-value num">{usd(purchase, 0)}</p>
            <dl>
              <div><dt>Creator fee ({percent}%)</dt><dd>{usd(fee)}</dd></div>
              <div><dt>Buyer pays</dt><dd>{usd(purchase + fee)}</dd></div>
            </dl>
          </div>
          <p className="landing-fee-credit"><span>Creator receives <small>Demo buying power</small></span><strong>{usd(fee)}</strong></p>
        </div>
        <div className="landing-chapter-copy">
          <p>Publish your basket and share one link. Set a purchase fee and follow the orders and credits in Creator Studio.</p>
          <LandingLink href="/creator" variant="lime">Open Creator Studio</LandingLink>
        </div>
      </div>
    </section>
  );
}

export function LandingStart() {
  return (
    <section className="landing-start" aria-labelledby="landing-start-title">
      <div className="landing-inner landing-start-inner">
        <h2 className="landing-heading" id="landing-start-title">What would you put in yours?</h2>
        <div className="landing-start-actions">
          <LandingLink href="/create">Build your index</LandingLink>
          <p>Start with $10,000 in demo buying power.</p>
        </div>
      </div>
    </section>
  );
}
