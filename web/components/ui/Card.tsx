import NextLink from "next/link";
import type { ReactNode } from "react";

// Glass surface. With `href` the whole card is one link (never nested links); otherwise it is a plain box.
export function Card({ variant = "plain", href, children }: { variant?: "plain" | "results" | "section"; href?: string; children: ReactNode }) {
  const cls = `card card-${variant}`;
  return href ? (
    <NextLink className={`${cls} card-link`} href={href}>
      {children}
    </NextLink>
  ) : (
    <div className={cls}>{children}</div>
  );
}
