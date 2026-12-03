import type { Metadata } from "next";
import { connection } from "next/server";
import { ExploreMarket } from "@/components/explore-market";
import { readDesk, usesTemporaryDatabase } from "@/lib/desk-db";
import { syncedRead } from "@/lib/desk-sync";
import { seedIndexes } from "@/lib/index-model";
import { getStocks } from "@/lib/stocks";

export const instant = false;

export const metadata: Metadata = {
  title: "Explore indexes on Base | Mandate",
  description: "Browse published and sample stock indexes on Mandate. See prices, holdings, and simulated performance.",
};

export default async function Page() {
  await connection();
  // Use the desk API when the page and API may have separate SQLite files.
  const useDeskCatalog = usesTemporaryDatabase();
  const initialIndexes = useDeskCatalog ? seedIndexes() : (await syncedRead(() => readDesk(null))).indexes;
  return <ExploreMarket stocks={await getStocks()} initialIndexes={initialIndexes} useDeskCatalog={useDeskCatalog} />;
}
