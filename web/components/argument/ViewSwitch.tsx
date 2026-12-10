"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { copy } from "@/copy";
import { CLAIM_PARAM, withClaim } from "@/lib/selection";
import type { View } from "./model";

// Two links styled as a segmented control, not tabs. They are routes, so the selected claim rides in the query string.
// T041 names /argument and /argument/cae; next.config.ts sets trailingSlash, so the served routes (and these hrefs) end in a slash.
const PATHS = { gsn: "/argument/", cae: "/argument/cae/" } as const;
type Props = { current: View; paths?: Record<View, string> };

function Switch({ current, paths = PATHS, claim }: Props & { claim: string | null }) {
  return (
    <nav className="switch" aria-label={copy["argview.nav"].text}>
      {(["gsn", "cae"] as const).map((v) => (
        <Link key={v} scroll={false} href={withClaim(paths[v], claim)} aria-current={v === current ? "page" : undefined}>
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
