"use client";

import { usePathname } from "next/navigation";

const FULL_BLEED_PATHS = new Set(["/", "/account"]);

export function SiteMain({ children }: { children: React.ReactNode }) {
  const fullBleed = FULL_BLEED_PATHS.has(usePathname());
  return <main className={fullBleed ? "w-full" : "mx-auto w-full max-w-[1180px] px-5 pb-16 sm:px-8"}>{children}</main>;
}
