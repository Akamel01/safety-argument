import Link from "next/link";
import type { ReactNode } from "react";
import { copy } from "@/copy";
import { BottomNav } from "./BottomNav";
import { Crown } from "./Crown";
import { Footer } from "./Footer";
import { SkipLink } from "./SkipLink";
import { TopNav } from "./TopNav";

// Page frame: skip link, header (Crown, wordmark, TopNav from 720), main, disclaimer footer, BottomNav below 720.
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <>
      <SkipLink />
      <header className="top">
        <Link className="brand" href="/">
          <Crown />
          <span>{copy["shell.brand"].text}</span>
        </Link>
        <TopNav />
      </header>
      <main id="main">{children}</main>
      <Footer />
      <BottomNav />
    </>
  );
}
