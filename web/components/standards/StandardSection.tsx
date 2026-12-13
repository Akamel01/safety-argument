"use client";
import { useEffect, useState } from "react";
import { DisclosureToggle } from "@/components/argument/DisclosureToggle";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { copy } from "@/copy";
import { fill } from "@/lib/fill";
import type { Section } from "./model";
import { StandardsMatrix } from "./StandardsMatrix";

const ROW_LIMIT = 20;

// One standard: its name as the H2 with a DisclosureToggle (a button with aria-expanded), then its edition notice, licence credits and matrix.
// The matrix is in the page HTML whether the section is open or not; closed only hides it (from 1024 px every section shows and the toggle is hidden by CSS).
// A jump link to a closed section opens it. Past ROW_LIMIT rows the rest wait behind Show all.
export function StandardSection({ section, open: open0 }: { section: Section; open: boolean }) {
  const [open, setOpen] = useState(open0);
  const [all, setAll] = useState(false);
  const panel = `std-panel-${section.std}`;
  useEffect(() => {
    const show = () => {
      if (window.location.hash === `#std-${section.std}`) setOpen(true);
    };
    show();
    window.addEventListener("hashchange", show);
    return () => window.removeEventListener("hashchange", show);
  }, [section.std]);
  const cut = !all && section.rows.length > ROW_LIMIT;
  return (
    <section id={`std-${section.std}`} className="std" data-standard={section.std} aria-labelledby={`std-h-${section.std}`}>
      <div className="std-head">
        <h2 id={`std-h-${section.std}`}>{section.name}</h2>
        <DisclosureToggle open={open} onToggle={() => setOpen(!open)} controls={panel} label={fill(copy["standards.toggle"].text, { standard: section.name })} />
      </div>
      <div id={panel} className="std-panel" hidden={!open}>
        {section.editionNote ? <Notice>{fill(copy["standards.notice.edition"].text, { edition_note: section.editionNote })}</Notice> : null}
        {section.credits.map((c) => (
          <p key={c} className="std-credit mute">
            {c}
          </p>
        ))}
        <StandardsMatrix section={section} limit={cut ? ROW_LIMIT : undefined} />
        {cut ? (
          <Button variant="secondary" onClick={() => setAll(true)}>
            {copy["data.ledger.showall"].text}
          </Button>
        ) : null}
      </div>
    </section>
  );
}
