import { Composer } from "@/components/composer";
import { PromptBox } from "@/components/prompt-box";
import { EXAMPLE_PROMPTS } from "@/lib/examples";
import { getStocks } from "@/lib/stocks";
import Link from "next/link";

export const instant = false;

export default async function Page({ searchParams }: PageProps<"/create">) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q : "";

  if (!query)
    return (
      <section className="mx-auto max-w-[560px] pt-16 text-center">
        <h1 className="mb-8 text-[34px] font-medium tracking-[-0.02em]">What should your index hold?</h1>
        <PromptBox autoFocus />
        <ul className="mt-6 divide-y divide-line text-left">
          {EXAMPLE_PROMPTS.map((p) => (
            <li key={p}>
              <Link href={`/create?q=${encodeURIComponent(p)}`} className="block py-3 text-[15px] text-ink-2 transition-colors hover:text-ink">
                {p}
              </Link>
            </li>
          ))}
        </ul>
      </section>
    );

  return <Composer key={query} stocks={await getStocks()} query={query} />;
}
