import { Portfolio } from "@/components/portfolio";
import { getStocks } from "@/lib/stocks";

export default async function Page() {
  return <Portfolio stocks={await getStocks()} />;
}
