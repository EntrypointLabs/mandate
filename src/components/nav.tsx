"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/lib/store";

const LINKS = [
  { href: "/explore", label: "Explore" },
  { href: "/portfolio", label: "Portfolio" },
  { href: "/creator", label: "Creator studio" },
];

export function Nav() {
  const path = usePathname();
  const account = useStore((state) => state.account);
  const refresh = useStore((state) => state.refresh);

  useEffect(() => {
    void refresh();
    const onFocus = () => void refresh();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [refresh, path]);

  if (path === "/account") return null;

  if (path === "/") return (
    <header className="landing-header">
      <div className="landing-inner landing-header-inner">
        <Link href="/" className="flex items-center gap-2 text-xl font-bold tracking-tight"><Mark />Mandate</Link>
        <nav aria-label="Main navigation" className="landing-nav-links">
          <Link href="/explore">Explore</Link>
          <Link href="/portfolio">Portfolio</Link>
          <Link href="/creator">Creator Studio</Link>
        </nav>
        <div className="landing-header-actions">
          <Link href={account ? "/portfolio" : "/account"} className="landing-header-signin">{account ? "Portfolio" : "Sign in"}</Link>
          <Link href="/create" className="landing-header-create">Create index</Link>
        </div>
      </div>
    </header>
  );

  return (
    <header className="mx-auto flex w-full max-w-[1180px] flex-wrap items-center justify-between px-5 py-4 sm:px-8">
      <div className="flex items-center gap-5">
        <Link href="/" className="flex items-center gap-2 text-[20px] font-semibold tracking-[-0.02em]">
          <Mark />
          Mandate
        </Link>
        <nav className="hidden items-center gap-5 text-[15px] font-medium md:flex">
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
      <div className="flex items-center gap-2 sm:gap-4">
        <Link href={account ? "/portfolio" : "/account"} className="max-w-24 truncate rounded-full px-2 py-2 text-[13px] font-semibold hover:bg-tray sm:max-w-40">
          {account ? `@${account.handle}` : "Sign in"}
        </Link>
        <Link
          href="/create"
          className="rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-white transition-transform active:scale-[0.97]"
        >
          Create index
        </Link>
      </div>
      <nav aria-label="Main navigation" className="mt-3 flex w-full gap-4 border-t border-line pt-3 text-sm md:hidden">
        {LINKS.map((item) => <Link key={item.href} href={item.href}
          aria-current={path === item.href ? "page" : undefined}
          className={path === item.href ? "font-semibold text-ink" : "text-ink-3"}>{item.label}</Link>)}
      </nav>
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
