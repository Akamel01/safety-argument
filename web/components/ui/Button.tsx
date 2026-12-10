"use client";
import NextLink from "next/link";
import { useId, type ReactNode } from "react";
import { LivingMarkStatus } from "./LivingMarkStatus";

type Props = {
  variant?: "primary" | "secondary" | "ghost"; // no destructive variant: the product has no deletes
  disabled?: boolean;
  reason?: string; // shown next to a disabled button, and its description
  loading?: "developing" | "waiting"; // the mark precedes the button; the button is inert and keeps its label
  href?: string;
  type?: "button" | "submit";
  onClick?: () => void;
  children: ReactNode;
};

export function Button({ variant = "primary", disabled, reason, loading, href, type = "button", onClick, children }: Props) {
  const reasonId = useId();
  const off = disabled || !!loading;
  const cls = `btn btn-${variant}`;
  const control =
    href && !off ? (
      <NextLink className={cls} href={href}>
        {children}
      </NextLink>
    ) : (
      <button
        type={type}
        className={cls}
        aria-disabled={off || undefined}
        aria-busy={loading ? true : undefined}
        aria-describedby={disabled && reason ? reasonId : undefined}
        onClick={off ? (e) => e.preventDefault() : onClick}
      >
        {children}
      </button>
    );
  if (!loading && !(disabled && reason)) return control;
  return (
    <span className="btn-wrap">
      {loading ? <LivingMarkStatus state={loading} /> : null}
      {control}
      {disabled && reason ? (
        <span id={reasonId} className="btn-reason" data-reason>
          {reason}
        </span>
      ) : null}
    </span>
  );
}
