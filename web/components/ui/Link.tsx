import { ExternalLink } from "lucide-react";
import NextLink from "next/link";
import type { ReactNode } from "react";
import { copy } from "@/copy";

// Inline link. An external URL gets the icon and the visually hidden "(opens source)"; the underline is always there.
export function Link({ href, children }: { href: string; children: ReactNode }) {
  if (href.startsWith("/")) return <NextLink className="lnk" href={href}>{children}</NextLink>;
  return (
    <a className="lnk" href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <ExternalLink className="ic" strokeWidth={1.5} aria-hidden="true" />
      <span className="vh"> {copy["common.link.external"].text}</span>
    </a>
  );
}
