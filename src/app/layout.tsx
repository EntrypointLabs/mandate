import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { SiteFooter } from "@/components/site-footer";
import { Nav } from "@/components/nav";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Mandate: stock indexes you can describe, share and buy in one click",
  description:
    "Describe an index in plain words. Mandate builds the basket from tokenized stocks on Base, shows its working, and only rebalances inside the rules you approve.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} antialiased`}>
      <body className="min-h-dvh">
        <Nav />
        <main className="site-main mx-auto w-full max-w-[1180px] px-5 pb-16 sm:px-8">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
