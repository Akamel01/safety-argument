"use client";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { copy } from "@/copy";
import "./data.css";

// A table wider than its box scrolls inside this labelled, focusable region; the hint shows only while it overflows.
export function ScrollRegion({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [over, setOver] = useState(false);
  const hint = useId();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const check = () => setOver(el.scrollWidth > el.clientWidth);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, []);
  return (
    <div className="dscroll">
      <div ref={ref} className="scroll" role="region" aria-label={label} aria-describedby={over ? hint : undefined} tabIndex={0}>
        {children}
      </div>
      <p id={hint} className="scroll-hint" hidden={!over}>
        {copy["data.scroll.hint"].text}
      </p>
    </div>
  );
}
