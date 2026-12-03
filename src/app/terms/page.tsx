import type { Metadata } from "next";
import { Contact, LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Terms | Mandate",
  description: "The terms for using the Mandate demo.",
};

export default function Page() {
  return (
    <LegalPage title="Terms" intro="Mandate is a demonstration built for Base’s Stocks Maxxing Season. By creating an account or using the site you agree to these terms.">
      <h2>1. It’s a demo</h2>
      <p>
        Balances, orders, creator fees and performance history on this site are simulated. No real money or real
        securities change hands, and the demo buying power you receive has no cash value and can’t be withdrawn.
        Any on-chain features run on the Base Sepolia test network, using test tokens with no value.
      </p>

      <h2>2. Not investment advice</h2>
      <p>
        Indexes on Mandate are made by their creators, not by us. Nothing on the site is a recommendation to buy or
        sell anything, and past or simulated performance says nothing about future results. Stock quotes come from
        public data sources and may be delayed, incomplete or wrong.
      </p>

      <h2>3. Who can use it</h2>
      <p>
        You must be at least 18. Tokenized stocks on Base are only offered to eligible people outside the United
        States, so Mandate doesn’t offer trading of real tokenized stocks to US persons. The demo itself is for
        evaluation only.
      </p>

      <h2>4. Your account</h2>
      <p>
        Keep your sign-in secure and use your own email address or social account. Choose a username that isn’t
        offensive and doesn’t impersonate anyone. We may remove indexes, usernames or accounts that break these
        terms, and we may reset demo data at any time.
      </p>

      <h2>5. What you publish</h2>
      <p>
        When you publish an index, its name, description, holdings and rules become public and anyone with the link
        can view them. Don’t publish anything unlawful, misleading or that you don’t have the right to share.
      </p>

      <h2>6. No warranty</h2>
      <p>
        The site is provided as is, without any warranty, and may be unavailable, change or stop at any time. To the
        extent the law allows, we aren’t liable for any loss arising from your use of the demo.
      </p>

      <h2>7. Changes and contact</h2>
      <p>
        We may update these terms; the date at the top shows the latest version. Questions go to <Contact />.
      </p>
    </LegalPage>
  );
}
