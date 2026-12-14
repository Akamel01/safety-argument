"use client";
import { useState } from "react";
import { DefeaterStatusChip } from "@/components/argument/DefeaterStatusChip";
import { Button } from "@/components/ui/Button";
import { Link } from "@/components/ui/Link";
import { EmptyState } from "@/components/ui/EmptyState";
import { LivingMarkStatus } from "@/components/ui/LivingMarkStatus";
import { Notice } from "@/components/ui/Notice";
import { copy } from "@/copy";
import { fill } from "@/lib/fill";
import "./data.css";
import { fmt } from "./format";
import type { LedgerRow } from "./ledger";
import { ScrollRegion } from "./ScrollRegion";

const STATUSES = ["open", "residual", "eliminated"] as const;
const word = { open: copy["common.defeater.open"].text, residual: copy["common.defeater.residual"].text, eliminated: copy["common.defeater.eliminated"].text };
const reload = () => window.location.reload();

// Columns id, type, target, status chip, reason. Filter by branch and status with native selects; rows arrive sorted
// (see ledgerRows). The count sits in a polite live region. loading shows the mark, error a notice with Reload.
// `linkTargets` are the ids of targets that have a claim page: they link to it. `limit` shows only the first rows until "Show all"; `initialBranch` and `initialStatus` preset the filters, and a value that is not an option is ignored.
export function DefeaterLedger({ rows, branches, state = "default", limit, initialBranch, initialStatus, linkTargets }: { rows: LedgerRow[]; branches: string[]; state?: "default" | "loading" | "error"; limit?: number; initialBranch?: string; initialStatus?: string; linkTargets?: string[] }) {
  const [branch, setBranch] = useState(initialBranch && branches.includes(initialBranch) ? initialBranch : "");
  const [status, setStatus] = useState(initialStatus && (STATUSES as readonly string[]).includes(initialStatus) ? initialStatus : "");
  const [all, setAll] = useState(false);
  if (state === "loading") return <LivingMarkStatus state="loading" />;
  if (state === "error")
    return (
      <Notice variant="error" action={<Button variant="secondary" onClick={reload}>{copy["confidence.error.network"].action}</Button>}>
        {copy["confidence.error.network"].text}
      </Notice>
    );
  if (rows.length === 0) return <EmptyState text={copy["confidence.ledger.empty"].text} action={<Button onClick={reload}>{copy["confidence.ledger.empty"].action}</Button>} />;
  const matched = rows.filter((r) => (!branch || r.branch === branch) && (!status || r.status === status));
  const cut = limit !== undefined && !all && matched.length > limit;
  const shown = cut ? matched.slice(0, limit) : matched;
  return (
    <div className="ledger" data-testid="defeater-ledger">
      <div className="filters">
        <label className="fld">
          <span>{copy["data.filter.branch"].text}</span>
          <select value={branch} onChange={(e) => setBranch(e.target.value)}>
            <option value="">{copy["data.filter.all"].text}</option>
            {branches.map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </label>
        <label className="fld">
          <span>{copy["data.col.status"].text}</span>
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">{copy["data.filter.all"].text}</option>
            {STATUSES.map((s) => <option key={s} value={s}>{word[s]}</option>)}
          </select>
        </label>
      </div>
      <p role="status" className="mute" data-count>
        {fill(copy["data.ledger.count"].text, { shown: fmt.int(shown.length), total: fmt.int(rows.length) })}
      </p>
      <ScrollRegion label={copy["confidence.ledger.title"].text}>
        <table className="dtable">
          <caption className="vh">{copy["confidence.ledger.title"].text}</caption>
          <thead>
            <tr>
              <th scope="col">{copy["data.col.id"].text}</th>
              <th scope="col">{copy["data.col.type"].text}</th>
              <th scope="col">{copy["data.col.target"].text}</th>
              <th scope="col">{copy["data.col.status"].text}</th>
              <th scope="col">{copy["data.col.reason"].text}</th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 ? (
              <tr><td colSpan={5}>{copy["data.ledger.nomatch"].text}</td></tr>
            ) : (
              shown.map((r) => (
                <tr key={r.id} id={r.id}>
                  <th scope="row">{r.id}</th>
                  <td>{r.type}</td>
                  <td>{linkTargets?.includes(r.target) ? <Link href={`/claims/${r.target}/`}>{r.target}</Link> : r.target}</td>
                  <td><DefeaterStatusChip status={r.status} /></td>
                  <td className="reason">{r.reason}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </ScrollRegion>
      {cut && <Button variant="secondary" onClick={() => setAll(true)}>{copy["data.ledger.showall"].text}</Button>}
    </div>
  );
}
