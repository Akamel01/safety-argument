import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { copy } from "@/copy";
import { fill } from "@/lib/fill";
import "./home.css";
import type { HomeModel } from "./model";
import { ResultsLine } from "./ResultsLine";
import { TopClaimFrame } from "./TopClaimFrame";

// The first screen: what this is, the top claim and results, the disclaimer, Open the argument, the published run.
export function HomeHero({ model, children }: { model: HomeModel; children?: ReactNode }) {
  return (
    <div className="lead">
      <h1>{copy["home.title"].text}</h1>
      <p className="what">{copy["home.what"].text}</p>
      <div className="hero-card">
        <Card variant="results">
          <TopClaimFrame line={model.topLine} />
          <ResultsLine line={model.resultsLine} />
        </Card>
      </div>
      <p className="illus">{copy["common.disclaimer"].text}</p>
      <div className="cta-row">
        <Button href="/argument/">{copy["home.cta"].text}</Button>
      </div>
      {model.runId ? <p className="runid">{fill(copy["home.runid"].text, { run_id: model.runId })}</p> : null}
      {children}
    </div>
  );
}
