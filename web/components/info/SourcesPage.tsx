import { ErrorState } from "@/components/ui/ErrorState";
import { Link } from "@/components/ui/Link";
import { Notice } from "@/components/ui/Notice";
import { copy } from "@/copy";
import "./info.css";
import type { SourcesModel } from "./model";

const COLS = ["cite", "locator", "usedby", "link"] as const;
const label = (k: (typeof COLS)[number]) => copy[`sources.col.${k}` as const].text;

// Every source of the snapshot. A wide table from 1024; below that each source is a group of labelled lines (CSS only, the roles keep the table semantics).
export function SourcesPage({ model }: { model: SourcesModel }) {
  return (
    <div className="page wide info-sources">
      <h1>{copy["sources.title"].text}</h1>
      <p className="illus">{copy["common.disclaimer"].text}</p>
      {model.rows.length === 0 ? (
        <ErrorState variant="sourcesEmpty" />
      ) : (
        <>
          {model.anyNoLocator ? <Notice>{copy["state.sources.partial"].text}</Notice> : null}
          {model.anySecondary ? <Notice>{copy["sources.note.secondary"].text}</Notice> : null}
          <p id="sources-cap" className="cap">
            {copy["sources.caption"].text}
          </p>
          <table className="stable sources" role="table" aria-labelledby="sources-cap">
            <thead>
              <tr role="row">
                {COLS.map((k) => (
                  <th key={k} scope="col" role="columnheader">
                    {label(k)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody role="rowgroup">
              {model.rows.map((r, i) => (
                <tr key={i} role="row">
                  <td role="cell" data-label={label("cite")}>
                    <cite>{r.cite}</cite>
                    {r.secondary ? <span className="tag">{copy["sources.tag.secondary"].text}</span> : null}
                  </td>
                  <td role="cell" data-label={label("locator")} data-locator>
                    {r.locator.trim() || copy["sources.notgiven"].text}
                  </td>
                  <td role="cell" data-label={label("usedby")} data-usedby>
                    {r.usedBy.length || r.areas.length ? (
                      <>
                        {r.usedBy.map((id) => (
                          <span key={id}>
                            <span className="uid">
                              <Link href={`/claims/${id}/`}>{id}</Link>
                            </span>{" "}
                          </span>
                        ))}
                        {r.areas.map((a) => (
                          <span key={a}>
                            <span className="uid">{copy[`sources.usedby.${a}` as const].text}</span>{" "}
                          </span>
                        ))}
                      </>
                    ) : (
                      copy["sources.usedby.none"].text
                    )}
                  </td>
                  <td role="cell" data-label={label("link")} className="surl">
                    <Link href={r.url}>{r.url}</Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}
