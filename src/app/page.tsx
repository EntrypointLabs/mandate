import { Home } from "@/components/home";
import { getStocks } from "@/lib/stocks";

export default async function Page() {
  return <Home stocks={await getStocks()} />;
}
