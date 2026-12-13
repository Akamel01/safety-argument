"use client";
import { useState } from "react";
import { copy } from "@/copy";
import { fill } from "@/lib/fill";
import { Button } from "./Button";

const V = {
  network: { key: "common.error.network", href: undefined },
  methodology: { key: "methodology.error.network", href: undefined },
  sources: { key: "sources.error.network", href: undefined },
  confidence: { key: "confidence.error.network", href: undefined },
  standards: { key: "standards.error.network", href: undefined },
  sourcesEmpty: { key: "sources.empty", href: undefined },
  notfound: { key: "common.error.notfound", href: "/" },
  claimNotfound: { key: "claim.error.notfound", href: "/argument/" },
  failed: { key: "run.state.failed", href: "/owner/" },
  denied: { key: "owner.denied", href: undefined },
} as const;

const RELOADS = new Set<keyof typeof V>(["network", "methodology", "sources", "confidence", "standards", "sourcesEmpty"]);

// Says what happened and what to do. network (and the screen-specific ones) reload the page; denied calls `onAction` (sign out); the others link.
// While retrying (network click, or `retrying`) the button shows the `waiting` mark and goes inert.
export function ErrorState({ variant, reason, onAction, retrying }: { variant: keyof typeof V; reason?: string; onAction?: () => void; retrying?: boolean }) {
  const [busy, setBusy] = useState(false);
  const { key, href } = V[variant];
  const { text, action } = copy[key] as { text: string; action: string };
  const reload = () => {
    setBusy(true);
    window.location.reload();
  };
  return (
    <div className="errorstate" role="alert">
      <p>{fill(text, { reason: reason ?? "" })}</p>
      <Button href={href} loading={retrying || busy ? "waiting" : undefined} onClick={RELOADS.has(variant) ? reload : onAction}>
        {action}
      </Button>
    </div>
  );
}
