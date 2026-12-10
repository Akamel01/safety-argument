import Link from "next/link";
import type { ReactNode } from "react";
import type { Status } from "@/lib/fixtures/prototype";

/** Marks a placeholder value. Nothing on a prototype page is a result of any run. */
export function Fx() {
  return (
    <span className="fx" title="Placeholder value. Not a result of any run.">
      fixture
    </span>
  );
}

export function StatusBadge({ status, fixture = true }: { status: Status; fixture?: boolean }) {
  const icon = status === "undeveloped" ? "undeveloped" : status === "supported" ? "supported" : "unsupported";
  return (
    <span className="r">
      <span className={`st st-${status}`}>
        <svg className="ic" width="16" height="16" aria-hidden="true">
          <use href={`#i-${icon}`} />
        </svg>
        <span>{status === "undeveloped" ? "Undeveloped" : status[0].toUpperCase() + status.slice(1)}</span>
      </span>
      {fixture && status !== "undeveloped" ? <Fx /> : null}
    </span>
  );
}

/** ADR 0020: until the Crown state library ships, the static Crown plus the state name as text. No animation. */
export function LivingMarkStatus({ mark, text }: { mark: string; text: string }) {
  return (
    <div className="mark" role="status" data-mark={mark}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/mark.svg" alt="" width={28} height={28} />
      <span>{text}</span>
      <span className="mark-state">{mark}</span>
    </div>
  );
}

export function ActionLink({ action, href }: { action?: string; href?: string }) {
  if (!action) return null;
  return href ? (
    <Link className="btn" href={href}>
      {action}
    </Link>
  ) : (
    <button type="button" className="btn" onClick={() => window.location.reload()}>
      {action}
    </button>
  );
}

export function Notice({ children, kind = "notice" }: { children: ReactNode; kind?: "notice" | "error" | "empty" }) {
  return (
    <div className={`note note-${kind}`} role={kind === "error" ? "alert" : undefined}>
      {children}
    </div>
  );
}

export function Section({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  const hid = `h-${id ?? title.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <section id={id} aria-labelledby={hid} className="sec">
      <h2 id={hid}>{title}</h2>
      {children}
    </section>
  );
}

/** A real link when the source has a URL; fixtures have none, so they read as placeholders, not citations. */
export function SourceLink({ url, children }: { url: string; children: ReactNode }) {
  if (!url) {
    return (
      <span>
        {children} <span className="fx">fixture (placeholder)</span>
      </span>
    );
  }
  return (
    <a href={url} className="ext">
      {children}
      <span className="vh"> (opens source)</span>
    </a>
  );
}
