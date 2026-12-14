"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { copy } from "@/copy";
import { fill } from "@/lib/fill";
import { PANEL_HEADING_ID } from "@/lib/selection";
import type { Element } from "@/lib/snapshot.types";
import { ClaimStatusBadge, type ClaimStatus } from "./ClaimStatusBadge";
import type { View } from "./model";

// Claim id (never truncated) then the text. On a phone the text clamps at six lines with a Show more button.
function NodeText({ id, href, selected, children }: { id?: string; href?: string; selected?: boolean; children: string }) {
  const text = useRef<HTMLSpanElement>(null);
  const [more, setMore] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const el = text.current!;
    const measure = () => {
      // only where the clamp applies (phone widths); an inline span has no clientHeight, so it must not be measured
      if (el.dataset.expanded === undefined) setMore(getComputedStyle(el).getPropertyValue("-webkit-line-clamp") !== "none" && el.scrollHeight > el.clientHeight + 1);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const body = (
    <>
      {id ? <span className="id">{id}</span> : null}{" "}
      <span ref={text} className="clamp" data-expanded={open ? "" : undefined}>{children}</span>
    </>
  );
  return (
    <>
      {href ? (
        <Link
          className="tx"
          data-claim-id={id}
          href={href}
          scroll={false}
          aria-current={selected ? "true" : undefined}
          onClick={() => document.getElementById(PANEL_HEADING_ID)?.focus({ preventScroll: true })}
        >
          {body}
        </Link>
      ) : (
        <span className="tx">{body}</span>
      )}
      <button type="button" className="more" data-more hidden={!more} aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? copy["argview.less"].text : copy["argview.more"].text}
      </button>
    </>
  );
}

export function ArgumentNode({ el, view, status, undeveloped = el.undeveloped, href, selected, toggle }: { el: Element; view: View; status?: ClaimStatus; undeveloped?: boolean; href?: string; selected?: boolean; toggle?: ReactNode }) {
  const claim = el.type === "claim";
  return (
    <div className={`node${undeveloped ? " und" : ""}`} data-el-id={el.id}>
      <span className="t">{copy[`argview.type.${view}.${el.type}`].text}</span>
      {toggle}
      <NodeText id={claim ? el.id : undefined} href={claim ? href : undefined} selected={selected}>{el.text}</NodeText>
      {view === "cae" && el.type === "strategy" ? <span className="tag">{el["x-cae-block"] ? fill(copy["argument.cae.blocktype"].text, { block_type: el["x-cae-block"] }) : copy["argument.cae.unset"].text}</span> : null}
      {status ? <ClaimStatusBadge status={status} /> : undeveloped ? <ClaimStatusBadge status="undeveloped" /> : null /* flagged undeveloped, not a claim: word and icon, never colour alone */}
    </div>
  );
}
