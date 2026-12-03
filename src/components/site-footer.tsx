"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const disclosure = "Mandate is a demo. Orders, balances, creator fees, and performance history are simulated. Stock quotes use Coinbase data or the bundled snapshot.";

export function SiteFooter() {
  const path = usePathname();
  if (path === "/" || path === "/account") return null;
  return (
    <footer className="mx-auto w-full max-w-[1180px] px-5 pb-10 text-[13px] leading-relaxed text-ink-3 sm:px-8">
      {disclosure}{" "}
      <Link href="/terms" className="underline underline-offset-4">Terms</Link> ·{" "}
      <Link href="/privacy" className="underline underline-offset-4">Privacy</Link>
    </footer>
  );

}
