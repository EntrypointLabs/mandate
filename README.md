# Mandate

Mandate is a demo marketplace for stock indexes. Sign in, build a basket manually or describe one, publish its rules, and share its public index page. A second account can buy and sell fractional index units with demo buying power.

## Run the demo

Use Node.js 24 and pnpm. Run `pnpm install` and `pnpm dev --port 3411`. Open http://localhost:3411.

## Run the illustrated landing preview

After installing dependencies, run `pnpm dev --hostname 127.0.0.1 --port 3416` in one terminal. In another, run `node cash-app-preview/build.mjs` and then `node cash-app-preview/serve.mjs 3411`. Open http://localhost:3411. The build downloads the published reference renderer and combines it with Mandate’s copy and artwork. Product links point to the Mandate app on port 3416 by default.

The Node server stores accounts, published baskets, orders, balances, and creator fees in SQLite at `.mandate-data/desk.sqlite`. Set `MANDATE_DEMO_DB` to an absolute path on a persistent volume to keep that state across server restarts. Serve the demo from one Node deployment with that volume. Share links use the deployment’s web address.

Vercel deployments without a configured database use temporary SQLite storage. Demo accounts, published indexes, and orders may reset when the function instance changes.

## Try both sides

1. Create a demo account and publish a basket with a creator fee.
2. Copy its link and open it in a separate browser profile. Create a second demo account, choose a purchase amount, and review the fee and total debit.
3. Return to Creator studio in the first account to see the active holder and fee credit.
4. Sell the position from the buyer’s order panel or open the position from Portfolio. Portfolio records both fills.

Sample indexes are available while the community catalog is empty. Charts show illustrative history. All trades and balances are simulated.

## Privy sign-in

Set `PRIVY_APP_ID` (or `NEXT_PUBLIC_PRIVY_APP_ID`) and the server-only `PRIVY_VERIFICATION_KEY` in your environment. Enable email, Google, and Apple in Privy and allow the app’s origin and account callback path. Mandate verifies the app-scoped Privy access token on the server before issuing its demo session. Without Privy settings, the form links to the local demo account flow. Existing password-based demo accounts are separate from Privy identities.
