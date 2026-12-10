"use client";
// T042-T044: the data patterns on the gallery, fed by the fixture snapshot (tests/fixtures/snapshot.full.json, test data
// only). Imported by page.gallery.tsx; absent from a plain build with the rest of the gallery.
import type { ReactNode } from "react";
import { CoverageMatrix } from "@/components/data/CoverageMatrix";
import { DataRow } from "@/components/data/DataRow";
import { DefeaterLedger } from "@/components/data/DefeaterLedger";
import { fmt } from "@/components/data/format";
import { labels } from "@/components/data/labels";
import { ledgerRows } from "@/components/data/ledger";
import { ResultsTable, resultRows } from "@/components/data/ResultsTable";
import type { Snapshot } from "@/lib/snapshot.types";
import { dataPatternsFixture } from "@/lib/fixtures/data-patterns";

const snap = dataPatternsFixture as unknown as Snapshot;
const claim = snap.claims["G-rr-4"];
const leaf = claim.leaf!;
const rows = resultRows(leaf.results!, snap.meta.params.threshold ?? 0);
const ledger = ledgerRows(snap);

const G = ({ id, children }: { id: string; children: ReactNode }) => (
  <div className="g" data-g={id}>
    {children}
  </div>
);

export function DataPatterns() {
  return (
    <>
      <section className="sec">
        <h2>DataRow</h2>
        <G id="DataRow.default">
          <ul className="drows">
            <DataRow
              label="G-rr-4"
              status={claim.status}
              cells={[
                { term: labels.events, value: fmt.int(leaf.events.value) },
                { term: labels.observed, value: fmt.rate(leaf.observed.value) },
                { term: labels.benchmark, value: fmt.rate(leaf.benchmark.value) },
              ]}
            />
          </ul>
        </G>
        <G id="DataRow.error">
          <ul className="drows">
            <DataRow label="G-rr-4" status="error" cells={[{ term: labels.events }, { term: labels.observed }, { term: labels.benchmark }]} />
          </ul>
        </G>
      </section>
      <section className="sec">
        <h2>ResultsTable</h2>
        <G id="ResultsTable.default"><ResultsTable rows={rows} /></G>
        <G id="ResultsTable.empty"><ResultsTable rows={[]} /></G>
      </section>
      <section className="sec">
        <h2>DefeaterLedger</h2>
        <G id="DefeaterLedger.default"><DefeaterLedger rows={ledger} branches={Object.keys(snap.branches)} /></G>
        <G id="DefeaterLedger.empty"><DefeaterLedger rows={[]} branches={[]} /></G>
      </section>
      <section className="sec">
        <h2>CoverageMatrix</h2>
        <G id="CoverageMatrix.default"><CoverageMatrix argument={snap.coverage.argument} branches={snap.branches} odd={snap.odd} /></G>
      </section>
    </>
  );
}
