import type { Level, Snapshot, Source } from "@/lib/snapshot.types";

// What the standards screen shows, worked out once at build from the snapshot (plain objects: they cross to the client).
// Rows, levels and sources are the snapshot's own (assembled in Python from the case and data/standards.yaml); this only lays them out.
export type ElRef = { id: string; href?: string };
export type Row = {
  key: string; // <standard>:<clause>, the catalogue key
  clause: string;
  title: string;
  level: Level;
  source: Source | null; // set for a SECONDARY row
  url: string; // the clause's source page
  addresses: ElRef[];
  partial: ElRef[];
  gap: ElRef[];
};
export type Section = { std: string; name: string; editionNote?: string; credits: string[]; rows: Row[] };
export type StandardsModel = { sections: Section[]; unchecked: boolean };

export function buildStandardsModel(snap: Snapshot): StandardsModel {
  if (snap.standards.matrices && !snap.standards.catalogue) throw new Error("snapshot has standards matrices but no catalogue"); // a broken snapshot fails the build
  const cat = snap.standards.catalogue ?? {}; // none at all: the empty state
  const els = new Map(snap.elements.map((e) => [e.id, e]));
  const defeaters = new Set(snap.ledger.map((d) => d.id));
  // the claim an element belongs to: itself, else the first claim above it (support or context), through strategies
  const claimOf = (id: string, seen = new Set<string>()): string | undefined => {
    const e = els.get(id);
    if (!e || seen.has(id)) return undefined;
    if (e.type === "claim") return id;
    seen.add(id);
    for (const p of snap.elements) {
      if ((p.supportedBy ?? []).includes(id) || (p.inContextOf ?? []).includes(id)) {
        const c = claimOf(p.id, seen);
        if (c) return c;
      }
    }
    return undefined;
  };
  const ref = (id: string): ElRef => {
    const claim = claimOf(id);
    if (claim) return { id, href: `/claims/${claim}/` };
    return defeaters.has(id) ? { id, href: `/confidence/#${id}` } : { id };
  };
  const sections = Object.entries(snap.standards.matrices ?? {}).map(([std, m]): Section => {
    const entries = Object.values(cat).filter((c) => c.standard === std);
    const first = entries[0];
    if (!first) throw new Error(`snapshot has a matrix for ${std} that is not in the catalogue`); // a broken snapshot fails the build
    return {
      std,
      name: `${first.standard_title}, ${first.edition}`,
      editionNote: entries.find((c) => c.edition_note)?.edition_note,
      credits: [...new Set(entries.flatMap((c) => (c.licence_note ? [c.licence_note] : [])))],
      rows: m.rows.map((r): Row => {
        const key = `${std}:${r.clause}`;
        const c = cat[key];
        if (!c) throw new Error(`snapshot has a matrix row ${key} that is not in the catalogue`);
        if (r.level === "SECONDARY" && !r.source) throw new Error(`snapshot has a secondary row ${key} with no source`);
        return { key, clause: r.clause, title: r.title, level: r.level, source: r.source, url: c.source_url, addresses: r.addresses.map(ref), partial: r.partial.map(ref), gap: r.gap.map(ref) };
      }),
    };
  });
  return { sections, unchecked: sections.some((s) => s.rows.some((r) => r.level === "TOC" || r.level === "SECONDARY")) };
}
