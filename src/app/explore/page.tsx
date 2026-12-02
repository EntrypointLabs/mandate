import type { Metadata } from "next";
import { connection } from "next/server";
import { ExploreMarket } from "@/components/explore-market";
import { readDesk, usesPreviewDatabase } from "@/lib/desk-db";
import { seedIndexes } from "@/lib/index-model";
import { getStocks } from "@/lib/stocks";

export const instant = false;

export const metadata: Metadata = {
  title: "Explore indexes on Base | Mandate",
  description: "Browse published and sample stock indexes on Mandate. See prices, holdings, and simulated performance.",
};

export default async function Page() {
  // Read the public catalog per request so newly published indexes appear for guests.
  await connection();
  const preview = usesPreviewDatabase();
  return <ExploreMarket stocks={await getStocks()} initialIndexes={preview ? seedIndexes() : readDesk(null).indexes} usePreviewCatalog={preview} />;
}
