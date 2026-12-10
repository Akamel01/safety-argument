import Link from "next/link";
import type { ReactNode } from "react";
import { BottomNav, TopNav } from "@/components/Nav";
import { DISCLAIMER } from "@/lib/copy";
import "./brand-tokens.css";
import "./globals.css";

export const metadata = { title: "Safety argument for an illustrative robotaxi fleet (prototype)" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
          <defs>
            <symbol id="i-supported" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><path d="M5 8.2l2.2 2.2L11 6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></symbol>
            <symbol id="i-unsupported" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2.4" /><path d="M5.5 8h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></symbol>
            <symbol id="i-undeveloped" viewBox="0 0 16 16"><path d="M8 1.5L14.5 8L8 14.5L1.5 8Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></symbol>
          </defs>
        </svg>
        <a className="skip" href="#main">Skip to content</a>
        <header className="top">
          <Link className="brand" href="/">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/mark.svg" alt="" width={34} height={34} />
            <span>Safety argument</span>
          </Link>
          <TopNav />
        </header>
        <main id="main">{children}</main>
        <footer className="foot-site">
          <p>{DISCLAIMER}</p>
          <p className="proto">Prototype: every number and status on these pages is a hand-made fixture, not a result of any run.</p>
          <p><Link href="/owner/">Owner sign-in</Link></p>
        </footer>
        <BottomNav />
      </body>
    </html>
  );
}
