"use client";
import { copy } from "@/copy";
import { fill } from "@/lib/fill";
import { Button } from "./Button";

const V = {
  network: { key: "common.error.network", href: undefined },
  notfound: { key: "common.error.notfound", href: "/" },
  failed: { key: "run.state.failed", href: "/owner/" },
  denied: { key: "owner.denied", href: undefined },
} as const;

// Says what happened and what to do. network reloads the page; denied calls `onAction` (sign out); the others link.
export function ErrorState({ variant, reason, onAction }: { variant: keyof typeof V; reason?: string; onAction?: () => void }) {
  const { key, href } = V[variant];
  const { text, action } = copy[key] as { text: string; action: string };
  return (
    <div className="errorstate" role="alert">
      <p>{fill(text, { reason: reason ?? "" })}</p>
      <Button href={href} onClick={variant === "network" ? () => window.location.reload() : onAction}>
        {action}
      </Button>
    </div>
  );
}
