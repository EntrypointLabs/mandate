"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/lib/store";

const LINKS = [
  { href: "/", label: "Explore" },
  { href: "/portfolio", label: "Portfolio" },
];

export function Nav() {
  const path = usePathname();

  useEffect(() => {
    void Promise.resolve(useStore.persist.rehydrate()).then(() => useStore.setState({ ready: true }));
  }, []);

  return (
    <header className="mx-auto flex w-full max-w-[1180px] items-center justify-between px-5 py-4 sm:px-8">
      <div className="flex items-center gap-7">
        <Link href="/" className="flex items-center gap-2 text-[20px] font-semibold tracking-[-0.02em]">
          <Mark />
          Mandate
        </Link>
        <nav className="hidden items-center gap-5 text-[15px] font-medium sm:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={path === l.href ? "page" : undefined}
              className={path === l.href ? "text-ink" : "text-ink-3 transition-colors hover:text-ink"}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
      <div className="flex items-center gap-4">
        <Link href="/portfolio" className="text-[14px] font-medium text-ink-3 sm:hidden">
          Portfolio
        </Link>
        <Link
          href="/create"
          className="rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-white transition-transform active:scale-[0.97]"
        >
          Create index
        </Link>
      </div>
    </header>
  );
}

function Mark() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden>
      <circle cx="5.2" cy="5.2" r="4.2" fill="currentColor" />
      <circle cx="14.8" cy="5.2" r="4.2" fill="currentColor" />
      <circle cx="5.2" cy="14.8" r="4.2" fill="currentColor" />
      <circle cx="14.8" cy="14.8" r="4.2" fill="#00c805" />
    </svg>
  );
}
