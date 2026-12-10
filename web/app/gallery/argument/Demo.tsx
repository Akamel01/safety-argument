// Dev gallery for the argument patterns: tree, detail panel and view switch together, as the argument screens will compose them.
import { ArgumentTree } from "@/components/argument/ArgumentTree";
import { DetailPanel } from "@/components/argument/DetailPanel";
import type { View } from "@/components/argument/model";
import { ViewSwitch } from "@/components/argument/ViewSwitch";
import { copy } from "@/copy";
import { ARGUMENT } from "@/lib/fixtures/argument";

const PATHS = { gsn: "/gallery/argument/", cae: "/gallery/argument/cae/" };

export function Demo({ view }: { view: View }) {
  return (
    <div className="page wide">
      <h1>{copy["argument.title"].text}</h1>
      <ViewSwitch current={view} paths={PATHS} />
      <p className="legend">{copy["argument.legend.undeveloped"].text}</p>
      <div className="arg-layout">
        <ArgumentTree data={ARGUMENT} view={view} />
        <DetailPanel data={ARGUMENT} />
      </div>
    </div>
  );
}
