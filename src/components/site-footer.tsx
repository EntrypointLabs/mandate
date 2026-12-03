"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const sections = [
  { title: "Invest", links: [
    { href: "/explore", label: "Explore indexes" },
    { href: "/portfolio", label: "Portfolio" },
  ] },
  { title: "Create", links: [
    { href: "/create", label: "Build an index" },
    { href: "/creator", label: "Creator Studio" },
  ] },
  { title: "Account", links: [
    { href: "/account?mode=register", label: "Create account" },
    { href: "/account", label: "Sign in" },
  ] },
  { title: "Legal", links: [
    { href: "/terms", label: "Terms" },
    { href: "/privacy", label: "Privacy" },
  ] },
];

const disclosure = "Mandate is a demo. Orders, balances, creator fees, and performance history are simulated. Stock quotes use Coinbase data or the bundled snapshot.";

export function SiteFooter() {
  const path = usePathname();
  if (path === "/account") return null;
  if (path !== "/") return (
    <footer className="mx-auto w-full max-w-[1180px] px-5 pb-10 text-[13px] leading-relaxed text-ink-3 sm:px-8">
      {disclosure}{" "}
      <Link href="/terms" className="underline underline-offset-4">Terms</Link> ·{" "}
      <Link href="/privacy" className="underline underline-offset-4">Privacy</Link>
    </footer>
  );

  return (
    <footer className="landing-footer">
      <div className="landing-inner">
        <nav className="landing-footer-links" aria-label="Footer navigation">
          <Link href="/" className="landing-footer-wordmark">Mandate</Link>
          {sections.map(({ title, links }) => (
            <div key={title}>
              <h2>{title}</h2>
              <ul>{links.map(({ href, label }) => <li key={href}><Link href={href}>{label}</Link></li>)}</ul>
            </div>
          ))}
        </nav>
        <p className="landing-footer-disclosure">{disclosure}</p>
      </div>
    </footer>
  );
}
