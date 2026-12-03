# Mandate: handoff

Last updated 3 December 2026.

Mandate lets someone build a stock index (by describing it in plain words or picking stocks), publish it
with locked rules, and let other people buy it in one order. It is an entry for Base's Stocks Maxxing
Season, Programmable Stock Markets track, under the "Build-your-own stock indexes" idea.

## Where it stands

| Area | State |
|---|---|
| Web app, full flow | Working. On `main` and live at mandate-ecru.vercel.app (Vercel project `mandate`) |
| Accounts, indexes, orders | Server-side SQLite (`src/lib/desk-db.ts`), not browser storage |
| Shared storage on Vercel | Code done; needs a Blob store connected to the project (see "To do by hand") |
| Sign-in | Privy (email code, Google, Apple), keys set on Vercel and live since 3 December 2026. Demo password accounts hidden |
| Stock list and prices | Live from Coinbase's public API, cached about a minute, snapshot fallback |
| Chart history | Simulated |
| Vault contracts | Written and tested (`contracts/`). Target: Base Sepolia. Not deployed yet |
| Wallet and on-chain buy/redeem/trim | Built into the index page; switches on once the contracts are deployed |
| Terms and Privacy | `/terms`, `/privacy`, linked from sign-up and the footer |
| Landing | Our own code (`src/components/landing.tsx`, `src/app/landing.css`) |
| Tests | 54, Vitest: engine, Blob sync, vault, deploy |

## To do by hand

These need an account or a key this repository can't hold.

1. **Connect a Blob store** (Vercel → Storage → Create → Blob, private, connect to `mandate` for Production
   and Preview). That adds `BLOB_READ_WRITE_TOKEN`; redeploy. Without it, Vercel keeps using a per-instance
   temporary database that can reset mid-demo.
2. **Finish Privy.** The app exists and `PRIVY_APP_ID` and `PRIVY_VERIFICATION_KEY` are set on Vercel for
   all environments; production serves the Privy sign-up. In dashboard.privy.io, check that email, Google
   and Apple are enabled and that `mandate-ecru.vercel.app` and the preview domains are allowed origins.
   Then run the email-code, Google and Apple paths on the live site in a real browser; they have not been
   run end to end yet.
3. **Deploy the contracts** with a Base Sepolia key that holds a little test ETH:
   `pnpm contracts:build && PRIVATE_KEY=0x… node contracts/scripts/deploy.mjs`. Commit the
   `contracts/deployments/84532.json` it writes; the index page's "On-chain vault" panel appears once that
   file has a factory. Run `node contracts/scripts/sync-prices.mjs` on a schedule to keep mock prices live.
4. **Read `/terms` and `/privacy`.** They promise that demo data is deleted after judging. Their contact,
   `NEXT_PUBLIC_MANDATE_CONTACT`, is set on Vercel to the team address (3 December 2026).

## Decisions taken

- **Testnet (Base Sepolia).** The rules allow it, and it sidesteps the open mainnet questions (can a
  contract hold B20 stock tokens, and where would it trade). Stock tokens, USDC, the price oracle and the
  swap venue are mocks we deploy.
- **The landing is ours.** The previous "approved landing" downloaded cash.app's live HTML and compiled
  JavaScript on every Vercel build and rewrote its text. That was a copyright and eligibility risk and made
  our build depend on their site. It is deleted; `landing.tsx` rebuilds the same look in our own code and is the
  landing. `cash-app-preview/` and `vercel.json` are gone.
- **Demo password accounts once Privy is on:** hidden, so there is one account system. Set
  `MANDATE_ALLOW_DEMO_ACCOUNTS=1` to keep them as a "Use a demo account instead" link (useful if judges
  should not need their own email).
- **Storage:** the SQLite file is synced to one private Vercel Blob with ETag-checked writes
  (`src/lib/desk-sync.ts`). Chosen because it needs no new vendor and keeps the existing SQL. Fine for
  demo traffic; every write uploads the whole file, so move to Postgres if usage grows.

## The competition

- **Event:** Stocks Maxxing Season, run by Base. https://base.org/stocksmaxxing, rules at
  https://www.base.org/stocksmaxxing/rules.
- **Deadline:** the official page said 12 December 2026, 11:59 PM UTC. Confirm before planning around it.
- **Submission:** a public X post with a demo video tagging @buildonbase, plus the form on the page.
- **Testnet is allowed** and not judged less favourably. **Not eligible:** projects enabling trading for US
  users.
- Existing competitors: Inphinity and Bundle Index already do build-your-own indexes on Base.

The brief's demo must show preference → basket → approval → rebalance, including one unavailable stock and
one breached weight limit. Both are in the demo script below.

## Running it

Node 22.18+ (24 recommended) and pnpm 10.

```bash
pnpm install
pnpm dev
```

```bash
pnpm test
```

```bash
pnpm typecheck && pnpm lint && pnpm build
```

Locally the database is `.mandate-data/desk.sqlite`. Set `MANDATE_DEMO_DB` to put it on a persistent
volume instead (single Node host). Environment variables, all optional:

| Variable | Effect |
|---|---|
| `BLOB_READ_WRITE_TOKEN` | Share the database through Vercel Blob |
| `MANDATE_DEMO_DB` | Absolute SQLite path (persistent volume); disables Blob sync |
| `PRIVY_APP_ID`, `PRIVY_VERIFICATION_KEY` | Privy sign-in |
| `MANDATE_ALLOW_DEMO_ACCOUNTS=1` | Keep password accounts alongside Privy |
| `NEXT_PUBLIC_MANDATE_CONTACT` | Contact on Terms and Privacy |
| `NEXT_PUBLIC_BASE_SEPOLIA_RPC_URL` | RPC for on-chain reads (defaults to the public one) |

Next.js is version 16 with Cache Components. Read `node_modules/next/dist/docs/` before changing routing
or data fetching. Things that already caught us out:

- A page that reads `params`/`searchParams` needs `export const instant = false` or a Suspense boundary.
- Uncached fetches during prerender fail the build. `getStocks()` uses `"use cache"` for that reason.
- `next build` type-checks app code at ES2017 whatever `tsconfig.json` says, so app code can't use
  bigint literals (`0n`); use `BigInt(0)`. Contract tests have their own `contracts/tsconfig.json`.
- A restored Turbopack build cache once shipped a stale `globals.css`;
  `turbopackFileSystemCacheForBuild: false` in `next.config.ts` prevents it (checked on the PR #4 build).

## Demo script

1. Sign up (`/account?mode=register`). Demo accounts start with $10,000.
2. Create: "Robotics with Boston Dynamics, no crypto, max 25% per company, keep 5% in cash".
3. The basket: NVDA 25%, TSLA 25%, AMZN 18%, GOOGL 18%, INTC 9%, cash 5%, each with its reason.
4. **Unavailable stock:** Boston Dynamics is flagged as privately held.
5. Publish, open the index, buy $1,000 (the review shows the split per stock).
6. **Breached limit, automatic:** in the creator's market controls, move NVDA +60%. It reaches ~34.8% and is
   trimmed back to 25%; Activity says why.
7. **Breached limit, needs approval:** switch auto-trim off, move again; "Approve this trim" appears.
8. On-chain (once deployed): the same index page's "On-chain vault" panel. Connect a wallet, get test
   USDC, buy, then redeem for the underlying test stock tokens. The vault enforces the same cap.

## Code map

```
src/
  app/
    page.tsx                Landing
    explore/, create/, creator/, portfolio/, i/[id]/, account/
    terms/, privacy/        Legal pages
    api/desk/route.ts       The one API: sign-in, publish, trade, simulate; every write goes through desk-sync
  components/
    landing.tsx             Landing sections (styles in app/landing.css)
    signup-flow.tsx, signup-privy.tsx, account-form.tsx, auth-shell.tsx   Sign-in
    index-view.tsx          Index page; onchain-panel.tsx is its vault panel
    composer.tsx, manual-builder.tsx, creator-studio.tsx, portfolio.tsx, explore-market.tsx
    legal-page.tsx, site-footer.tsx, nav.tsx, ui.tsx, chart.tsx
  lib/
    engine.ts               Pure rules: parse a prompt, build a basket, check and apply a trim (tested)
    desk-db.ts              SQLite schema and every server operation
    desk-sync.ts            Blob sync for SQLite on Vercel (tested with simulated write races)
    chain.ts                viem: wallet, vault reads, buy, redeem, trim, publish to the factory
    index-model.ts          Index type, seed indexes, settle()
    privy-server.ts         Privy settings and token verification
    stocks.ts, universe.ts, market.ts, history.ts, store.ts, format.ts
contracts/                  See contracts/README.md
```

## What is real and what is not

| Thing | Source |
|---|---|
| Stock names, symbols, prices | Coinbase `GET /v1/tokenized-stocks` (`nav_price`, a NAV, not a bid/ask) |
| Buyable stocks | Only those with a price: 13 of the profiled stocks on 1 December 2026 |
| Chart history | A repeatable random walk (`history.ts`) |
| Demo accounts, balances, orders, creator fees | Simulated, stored server-side |
| Creator fee in the demo | Charged per purchase. **The vault charges it on assets held** (streaming), as the product intends. Align the demo copy if that matters |
| Vault | Real contracts on Base Sepolia, with mock stock tokens, a hand-set oracle and a mock venue |

## Facts about tokenized stocks on Base (for a mainnet vault later)

From https://docs.base.org/specifications/b20/tokenized-stocks-on-base, read 1 December 2026.

- B20 tokens extend ERC-20 and are native precompiles. Decimals are 8; the mock tokens use 18, and the
  vault's `valueOf` assumes 18-decimal stock tokens. A mainnet vault must scale per token.
- Transfers can be blocked by policy (`isAuthorized(policyID, account)`). Unknown whether a vault contract
  passes. This decides whether a mainnet vault is possible.
- Dividends and splits change a `uiMultiplier()`.
- Prices are Chainlink feeds (8 decimals) that hold their last value out of hours; never settle on a stale
  feed. No DEX or venue is documented.

## Known gaps

- The Privy paths are configured against the real app but no one has completed a sign-in through them yet.
- The Blob sync has been tested against a simulated store, not yet the real service.
- The on-chain panel has been clicked through in a browser against the deployed contracts on a local chain
  with Base Sepolia's chain id (3 December 2026): connect, faucet, approve and buy, a 60% NVDA move flagged as
  over the cap, "Run the trim" (NVDA back to exactly 25.00%, proceeds to cash), and redeem in kind. Screenshots:
  `screenshots/onchain-*.png`. It has not yet run on Base Sepolia itself.
- A vault with a creator fee keeps a few cents' worth of fee shares after everyone else redeems, so its share
  price becomes dust ÷ dust. The panel shows "—" then; deposits still price fairly.
- Rule parsing covers seven themes and seven exclusions.
- Seeded creators and holder counts are invented.

Screenshots of sign-in, sign-up, Portfolio (empty and with a holding), Terms and the landing at desktop and
phone widths are in `screenshots/`.
