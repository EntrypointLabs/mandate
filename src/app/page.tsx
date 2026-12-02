import type { Metadata } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { LandingBuild, LandingHero, LandingShare, LandingTrade, LandingStart } from "@/components/landing-story";
import { seedIndexes } from "@/lib/index-model";
import { getStocks } from "@/lib/stocks";

const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-landing-display" });

export const metadata: Metadata = {
  title: "Mandate | Stocks are taking a new shape",
  description: "Build an index with the stocks you pick, share it with a link, and trade the whole basket in one order. Try Mandate with demo buying power.",
};

export default async function Page() {
  const stocks = await getStocks();
  const [sample] = seedIndexes();
  return (
    <div className={`landing-shell ${display.variable}`}>
      <LandingHero />
      <LandingBuild sample={sample} stocks={stocks} />
      <LandingTrade sample={sample} stocks={stocks} />
      <LandingShare />
      <LandingStart />
    </div>
  );
}
