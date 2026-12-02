import { IndexView } from "@/components/index-view";
import { getStocks } from "@/lib/stocks";

export const instant = false;

export default async function Page({ params }: PageProps<"/i/[id]">) {
  const { id } = await params;
  return <IndexView id={id} stocks={await getStocks()} />;
}
