"use client";
import { useState } from "react";
import { DefeaterStatusChip } from "@/components/argument/DefeaterStatusChip";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { copy } from "@/copy";
import "./data.css";
import { fmt } from "./format";
import { labels } from "./labels";
import type { LedgerRow } from "./ledger";
import { ScrollRegion } from "./ScrollRegion";

const STATUSES = ["open", "residual", "eliminated"] as const;
const word = { open: copy["common.defeater.open"].text, residual: copy["common.defeater.residual"].text, eliminated: copy["common.defeater.eliminated"].text };

// Columns id, type, target, status chip, reason. Filter by branch and status with native selects; rows arrive sorted
// (see ledgerRows). The count sits in a polite live region.
export function DefeaterLedger({ rows, branches }: { rows: LedgerRow[]; branches: string[] }) {
  const [branch, setBranch] = useState("");
  const [status, setStatus] = useState("");
  if (rows.length === 0)
    return <EmptyState text={copy["confidence.ledger.empty"].text} action={<Button onClick={() => window.location.reload()}>{copy["confidence.ledger.empty"].action}</Button>} />;
  const shown = rows.filter((r) => (!branch || r.branch === branch) && (!status || r.status === status));
  return (
    <div className="ledger">
      <div className="filters">
        <label className="fld">
          <span>{labels.branch}</span>
          <select value={branch} onChange={(e) => setBranch(e.target.value)}>
            <option value="">{labels.all}</option>
            {branches.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </label>
        <label className="fld">
          <span>{labels.status}</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">{labels.all}</option>
            {STATUSES.map((s) => <option key={s} value={s}>{word[s]}</option>)}
          </select>
        </label>
      </div>
      <p role="status" className="mute" data-count>
        {fmt.int(shown.length)} {labels.of} {fmt.int(rows.length)} {labels.shown}
      </p>
      <ScrollRegion label={copy["confidence.ledger.title"].text}>
        <table className="dtable">
          <caption className="vh">{copy["confidence.ledger.title"].text}</caption>
          <thead>
            <tr>
              <th scope="col">{labels.id}</th>
              <th scope="col">{labels.type}</th>
              <th scope="col">{labels.target}</th>
              <th scope="col">{labels.status}</th>
              <th scope="col">{labels.reason}</th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 ? (
              <tr><td colSpan={5}>{labels.noMatch}</td></tr>
            ) : (
              shown.map((r) => (
                <tr key={r.id}>
                  <th scope="row">{r.id}</th>
                  <td>{r.type}</td>
                  <td>{r.target}</td>
                  <td><DefeaterStatusChip status={r.status} /></td>
                  <td className="reason">{r.reason}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </ScrollRegion>
    </div>
  );
}
