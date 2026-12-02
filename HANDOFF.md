# Mandate: handoff

Last updated 2 December 2026.

Mandate lets someone describe a stock index in plain words, publish it with locked rules, and let
other people buy it in one click. It is an entry for Base's Stocks Maxxing Season, in the
Programmable Stock Markets track, under the "Build-your-own stock indexes" idea.

"Mandate" is a working name. Nothing depends on it except copy and the repo name.

## Where it stands

| Area | State |
|---|---|
| Web app, full flow | Working, on demo data |
| Stock list and prices | Live, from Coinbase's public API |
| Chart history | Simulated |
| Buying, selling, balances, indexes | Simulated in the browser (localStorage) |
| Smart contract (the vault) | Not started |
| Wallet connection | Not started |
| Deployment | Not deployed |
| Tests | None |

The single biggest gap is that nothing is on-chain. The next piece of work is the vault.

## The competition

- **Event:** Stocks Maxxing Season, run by Base. Page: https://base.org/stocksmaxxing. Rules:
  https://www.base.org/stocksmaxxing/rules.
- **Deadline:** the official page says 12 December 2026, 11:59 PM UTC. One news summary said
  5 December. Confirm on the official page before planning around either.
- **Track:** Programmable Stock Markets, $20,000 pool.
- **Submission:** a public X post with a demo video tagging @buildonbase, plus the submission form
  linked from the competition page.
- **Testnet is allowed** and the rules say it is not judged less favourably.
- **Not eligible:** projects that enable trading for US users. Coinbase tokenized stocks are only
  for eligible people outside the US.
- **Judging weights** are not on the official page. A secondary report claims half the score is
  real on-chain usage. Treat that as unverified.
- **Existing competitors:** Inphinity (https://www.inphinity.trade) and Bundle Index
  (https://www.bundleindex.xyz) already do build-your-own indexes on Base.

### What the brief requires the demo to show

Preference → basket → approval → rebalance, including:

1. One stock the user asked for that is unavailable.
2. One breached weight limit.

Both are covered today. See "Demo script" below.

## The product idea

The brief is one person building a basket. The product adds a layer on top:

- The basket is published as an index other people buy as one token.
- The creator earns a yearly fee on the assets held in it. The fee is on assets held, not on each
  purchase, so creators are paid for people staying in rather than for hype.
- The rules are locked at publish time. The creator cannot change the holdings afterwards.

The "can't rug" claim only holds if the vault enforces three things. The UI already states them, so
the contract must make them true:

1. The creator never has custody of the assets.
2. Any holder can redeem for the underlying value at any time.
3. The index can never add a stock or send assets anywhere else. The only trade it may make is
   trimming an over-cap holding back to the cap.

Out of scope for now: prediction markets on an index.

## Running it

Requires Node 24 and pnpm 10.

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000. There are no environment variables and no API keys.

Checks:

```bash
pnpm exec tsc --noEmit
pnpm exec eslint src
```

Next.js is version 16, which differs from older versions. `AGENTS.md` points at the bundled docs in
`node_modules/next/dist/docs/`. Two things that already caught us out:

- A page that reads `params` or `searchParams` needs `export const instant = false` (or a Suspense
  boundary), or it errors in development.
- A server-rendered page cannot read a plain value exported from a `"use client"` file. That is why
  the example prompts live in `src/lib/examples.ts` and not in `prompt-box.tsx`.

## Demo script

This path has been run in the browser end to end.

1. Open `/`. Eight seeded indexes show with charts, holders and assets.
2. Type or click: "Robotics with Boston Dynamics, no crypto, max 25% per company, keep 5% in cash".
3. The basket appears: NVDA 25%, TSLA 25%, AMZN 18%, GOOGL 18%, INTC 9%, cash 5%. Each holding
   shows why it is there and which rule set its weight.
4. **Unavailable stock:** an "Asked for, but not possible" panel says Boston Dynamics is privately
   held, and that nine robotics stocks are listed on Base but have no live price.
5. Name it, leave auto-trim on, press Review, then Publish index.
6. On the index page, press Review order, then Buy $1,000.00. The review step shows how the money
   splits per stock.
7. **Breached weight limit, automatic:** in the "Demo control" box choose NVDA and press +60%.
   NVDA reaches 34.8%, the index trims it back to 25%, and Activity logs why.
8. **Breached weight limit, ask first:** under Rules, switch auto-trim off, then press +60% again.
   Nothing trades. A banner at the top offers "Approve trim".
9. Open Portfolio to see the holding, the created index and the yearly fee.

To start clean, clear the site's localStorage (key `mandate-demo-v2`).

## Code map

```
src/
  app/
    page.tsx                Explore (home)
    create/page.tsx         Prompt entry, then the composer when ?q= is set
    i/[id]/page.tsx         One index
    portfolio/page.tsx      Holdings and created indexes
    layout.tsx, globals.css Shell, design tokens
  components/
    home.tsx                Hero, three chart cards, theme tabs, index table
    composer.tsx            Basket preview, backtest chart, rules, review and publish
    index-view.tsx          Price and chart, stats, holdings, rules, activity, buy panel, demo control
    portfolio.tsx
    chart.tsx               Spark (small) and PriceChart (hoverable), plain SVG
    ui.tsx                  Tray, IndexMark, WeightBar, Delta, Pills, Toggle, button styles
    prompt-box.tsx, nav.tsx
  lib/
    engine.ts               Pure logic: parse a prompt, build a basket, check and apply the rules
    universe.ts             Theme and exclusion tags per stock, and names that are not on Base
    stocks.ts               Fetches the live stock list, falls back to the snapshot
    stocks.snapshot.json    Stock list captured 1 December 2026
    history.ts              Simulated price history
    store.ts                Simulated ledger and seed indexes (zustand, saved to localStorage)
    market.ts               Hook that joins prices, history and index stats
    format.ts, examples.ts
```

### engine.ts

No React and no I/O, so it is the part to reuse and to test first.

- `parsePrefs(text, stocks)` reads themes, exclusions, a max weight, a cash reserve, named
  companies and names that are not on Base. It is keyword and regex based, not an AI model.
- `buildBasket(prefs, stocks)` picks candidates by theme fit (scored 1 to 3 in `universe.ts`),
  removes exclusions, drops stocks without a live price, keeps the top ten, and sizes them by score
  under the cap (`capWeights`). Anything it could not do becomes a `Flag`.
- `checkMandate(positions, cash, prices, mandate)` returns `null` when nothing is over the cap, or a
  `Proposal` with the trades needed. The proposal says whether the rules allow it to run without
  asking (`allowed`) and, if not, why (`blockedBy`).
- `applyProposal` executes a proposal on the positions.

Rules of a rebalance: sell the excess over the cap, top the cash reserve back up first, then spread
the rest across holdings under the cap in proportion to their targets.

A `Mandate` is: `maxWeight`, `cashFloor`, `tolerance` (1 point of drift is ignored), `autoTrim`,
`maxAutoTrade` (largest share of the index one automatic trim may trade), `feeBps`.

### store.ts

- An index holds units of each stock and dollars of cash **per index token**. Net asset value is
  units × prices + cash. A new index starts at $100.
- `movePrice` and `setAutoTrim` call `settle`, which runs `checkMandate` on every index and either
  applies the trim and logs it, or stores it as `pending` for approval.
- `shocks` are demo-only price multipliers layered on the live prices.
- The user starts with 10,000 demo USDC. The creator of a user-made index is the literal string
  `"you"`, and that is how the UI decides who may approve a trim or toggle auto-trim.

## What is real and what is not

| Thing | Source |
|---|---|
| Stock names, symbols, addresses, icons | `GET https://api.coinbase.com/v1/tokenized-stocks` (no key) |
| Stock prices | `nav_price` from that API. It is a net asset value, not a live bid or ask |
| Which stocks are buyable | Only those with a `nav_price`. On 1 December 2026 that was 13 of 435 |
| Chart history, 1D and 30D changes | A repeatable random walk per symbol in `history.ts` |
| Indexes, creators, holders, assets | Seeded in `store.ts` |
| Purchases, balances | Browser state only |
| Creator fee | Displayed, never charged or accrued |

The footer of every page states this.

## Facts about tokenized stocks on Base

From https://docs.base.org/specifications/b20/tokenized-stocks-on-base as read on 1 December 2026.
Re-check before building on any of it.

- Tokens are B20, an extension of ERC-20. Standard ERC-20 calls work.
- They are native precompiles with no bytecode at the address. Identify them by address, not symbol.
- Decimals are 8 per the API.
- Holding and trading on the secondary market is permissionless. KYC applies only to mint and redeem
  by Authorized Participants.
- Transfers can be blocked by a policy. Check `isAuthorized(policyID, account)`.
- Dividends and splits change a multiplier. One token is not always one share. Use `balanceOfUI` or
  apply `uiMultiplier()`.
- On-chain prices are Chainlink feeds with 8 decimals. Addresses:
  `GET https://api.coinbase.com/v1/tokenized-stocks/nav-feeds`. Feeds hold their last value outside
  market hours, so check `updatedAt` and never settle against a stale feed.

## Open questions for the vault

1. **Can a contract hold these tokens?** The docs do not say whether a contract address passes the
   transfer policy. This decides whether a mainnet vault is possible at all.
2. **No testnet stock tokens or faucet are documented.** A testnet build needs mock ERC-20s and
   mock price feeds.
3. **Where does the vault trade?** The docs name no DEX or liquidity venue for these tokens.
4. **Mainnet or testnet for the submission?** Testnet is allowed. Mainnet gives real usage but hits
   questions 1 and 3 and the non-US restriction.

## Suggested next steps

1. Decide testnet or mainnet, which settles most of the open questions.
2. Write the vault: deposit USDC and mint index tokens, redeem at any time, a permissionless
   `rebalance` that can only trim an over-cap holding within the stored mandate, and a streaming
   creator fee on assets. Port the rules from `engine.ts`, which is already written as pure
   functions.
3. Add wallet connection and swap `store.ts` for contract reads and writes. Keep the store's shape
   so the screens change little.
4. Replace the simulated history with real data, or keep it and keep the footer.
5. Add tests for `engine.ts` first: cap sizing, the unmet-cap flag, and the rebalance maths.
6. Deploy, record the demo video, post on X, submit the form.

## Design

The reference points are tokens.xyz and Robinhood, chosen by the product owner.

- From tokens.xyz: Inter, soft grey trays with white inner cards, a centred hero with one input,
  chart cards, large theme tabs, a table with sparklines, a hairline stats grid.
- From Robinhood: a large price with the change under it, an axis-free chart that is green or red
  with a dotted baseline, range pills, and a sticky order panel with a review step and a green pill
  button.
- Each index's logo is a ring drawn from its own weights (`IndexMark`).
- Design tokens are in `globals.css`. Green and red are reserved for gains, losses and the buy
  action.
- House rule: a screen should be readable in about three seconds, with one thing the eye lands on
  first.

## Known gaps

- Rule parsing covers seven themes and seven exclusions. Anything else gets a "not recognised" flag.
- The create and portfolio pages have not been checked at phone width.
- The stock snapshot will go stale. It is only a fallback when the API call fails.
- Seeded creators and holder counts are invented.
