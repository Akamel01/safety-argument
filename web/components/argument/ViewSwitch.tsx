"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { copy } from "@/copy";
import { CLAIM_PARAM, withClaim } from "@/lib/selection";
import type { View } from "./model";

// Two links styled as a segmented control, not tabs. They are routes, so the selected claim rides in the query string.
// T041 names /argument and /argument/cae; next.config.ts sets trailingSlash, so the served routes (and these hrefs) end in a slash.
const PATHS = { gsn: "/argument/", cae: "/argument/cae/" } as const;
type Props = { current: View; paths?: Record<View, string> };

// The switch is a route change, so the page remounts and the clicked link is gone. Client navigation keeps this module alive,
// so a flag set on click lets the new switch take focus back (argument-cae.md, Accessibility: focus stays on the ViewSwitch).
let switched = false;

function Switch({ current, paths = PATHS, claim }: Props & { claim: string | null }) {
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!switched) return;
    switched = false;
    nav.current?.querySelector<HTMLElement>("a[aria-current=page]")?.focus({ preventScroll: true });
  }, []);
  return (
    <nav ref={nav} className="switch" aria-label={copy["argview.nav"].text}>
      {(["gsn", "cae"] as const).map((v) => (
        <Link key={v} scroll={false} onClick={() => (switched = v !== current)} href={withClaim(paths[v], claim)} aria-current={v === current ? "page" : undefined}>
          {copy[`argument.switch.${v}`].text}
        </Link>
      ))}
    </nav>
  );
}

function WithClaim(props: Props) {
  return <Switch {...props} claim={useSearchParams().get(CLAIM_PARAM)} />;
}

// ?claim= is client-only, so the static HTML carries the plain links and the claim is added on hydration
export function ViewSwitch(props: Props) {
  return (
    <Suspense fallback={<Switch {...props} claim={null} />}>
      <WithClaim {...props} />
    </Suspense>
  );
}
