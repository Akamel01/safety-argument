import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Notice } from "@/components/ui/Notice";
import { copy } from "@/copy";
import "./standards.css";
import type { StandardsModel } from "./model";
import { StandardSection } from "./StandardSection";

// Which parts of the argument address, address in part, or leave a gap in each standard's clauses. One matrix per standard of the snapshot; at 1024 and up a jump list sits beside them.
// Everything comes from the snapshot's standards section; the page says it is an illustrative trace and never that the case meets a standard.
export function StandardsPage({ model }: { model: StandardsModel }) {
  return (
    <div className="page wide stds">
      <h1>{copy["standards.title"].text}</h1>
      {model.sections.length === 0 ? (
        <EmptyState text={copy["standards.empty"].text} action={<Button href="/argument/">{copy["standards.empty"].action}</Button>} />
      ) : (
        <>
          <div data-testid="standards-notice">
            <Notice>{copy["standards.notice.illustrative"].text}</Notice>
          </div>
          {model.unchecked ? <Notice>{copy["standards.notice.unchecked"].text}</Notice> : null}
          <div className="std-grid">
            <nav className="std-rail" aria-label={copy["standards.nav"].text}>
              <ul>
                {model.sections.map((s) => (
                  <li key={s.std}>
                    <a className="lnk" href={`#std-${s.std}`}>
                      {s.name}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="std-main">
              {model.sections.map((s, i) => (
                <StandardSection key={s.std} section={s} open={i === 0} />
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
