"use client";
// T037: the primitives gallery, a dev and test surface. Built only when NEXT_PUBLIC_GALLERY=1 (next.config.ts adds the
// `gallery.tsx` page extension then); a plain build has no /gallery route. Each variant sits in a data-g wrapper that
// tests/ui/primitives.spec.ts finds by id. Demo strings come from the copy files; the data is placeholder, not a result.
import { useState, type ReactNode } from "react";
import { ClaimStatusBadge, type ClaimStatus } from "@/components/argument/ClaimStatusBadge";
import { DefeaterStatusChip, type DefeaterStatus } from "@/components/argument/DefeaterStatusChip";
import { MnCount } from "@/components/argument/MnCount";
import { SourceLink } from "@/components/argument/SourceLink";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Link } from "@/components/ui/Link";
import { LivingMarkStatus } from "@/components/ui/LivingMarkStatus";
import { MARK_STATES } from "@/components/ui/marks";
import { Notice } from "@/components/ui/Notice";
import { OfflineBanner } from "@/components/ui/OfflineBanner";
import { copy } from "@/copy";
import { DataPatterns } from "./DataPatterns";

const G = ({ id, children }: { id: string; children: ReactNode }) => (
  <div className="g" data-g={id}>
    {children}
  </div>
);
const S = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="sec">
    <h2>{title}</h2>
    {children}
  </section>
);

const CLAIM: ClaimStatus[] = ["supported", "unsupported", "defeated", "too-close-to-call", "undeveloped", "loading", "error"];
const DEFEATER: DefeaterStatus[] = ["eliminated", "open", "residual"];

export default function Gallery() {
  const [clicks, setClicks] = useState(0);
  return (
    <div className="page">
      <h1>Primitives gallery</h1>
      <p className="mute">Development surface. Absent from a plain build.</p>

      <S title="Button">
        <G id="Button.primary"><Button onClick={() => setClicks(clicks + 1)}>{copy["home.cta"].text}</Button></G>
        <G id="Button.secondary"><Button variant="secondary">{copy["owner.run.start"].text}</Button></G>
        <G id="Button.ghost"><Button variant="ghost">{copy["run.publish"].text}</Button></G>
        <G id="Button.disabled"><Button disabled reason={copy["owner.run.busy"].text} onClick={() => setClicks(clicks + 1)}>{copy["owner.run.start"].text}</Button></G>
        <G id="Button.loading"><Button loading="developing">{copy["owner.run.start"].text}</Button></G>
        <p>Clicks: <output data-g="clicks">{clicks}</output></p>
      </S>

      <S title="Link">
        <G id="Link.external"><Link href="https://arxiv.org/abs/2505.01515">Kusano et al. 2025</Link></G>
        <G id="Link.internal"><Link href="/argument/">{copy["home.cta"].text}</Link></G>
      </S>

      <S title="Card">
        <G id="Card.plain"><Card>{copy["home.what"].text}</Card></G>
        <G id="Card.results"><Card variant="results">{copy["home.results"].text}</Card></G>
        <G id="Card.section"><Card variant="section">{copy["claim.section.criterion"].text}</Card></G>
        <G id="Card.link"><Card href="/argument/">{copy["home.title"].text}</Card></G>
      </S>

      <S title="Notice">
        <G id="Notice.info"><Notice>{copy["common.disclaimer"].text}</Notice></G>
        <G id="Notice.caution"><Notice variant="caution" action={<Button variant="secondary">{copy["common.error.network"].action}</Button>}>{copy["claim.partial"].text}</Notice></G>
        <G id="Notice.error"><Notice variant="error">{copy["owner.run.busy"].text}</Notice></G>
      </S>

      <S title="EmptyState">
        <G id="EmptyState"><EmptyState text={copy["home.empty"].text} action={<Button href="/argument/">{copy["home.empty"].action}</Button>} /></G>
      </S>

      <S title="ErrorState">
        <G id="ErrorState.network"><ErrorState variant="network" /></G>
        <G id="ErrorState.retrying"><ErrorState variant="network" retrying /></G>
        <G id="ErrorState.notfound"><ErrorState variant="notfound" /></G>
        <G id="ErrorState.failed"><ErrorState variant="failed" reason="the sampler did not converge" /></G>
        <G id="ErrorState.denied"><ErrorState variant="denied" /></G>
      </S>

      <S title="OfflineBanner">
        <G id="OfflineBanner"><OfflineBanner show /></G>
      </S>

      <S title="LivingMarkStatus">
        {MARK_STATES.map((m) => (
          <G key={m} id={`LivingMarkStatus.${m}`}><LivingMarkStatus state={m} /></G>
        ))}
      </S>

      <S title="ClaimStatusBadge">
        {CLAIM.map((s) => (
          <G key={s} id={`ClaimStatusBadge.${s}`}><ClaimStatusBadge status={s} /></G>
        ))}
      </S>

      <S title="DefeaterStatusChip">
        {DEFEATER.map((s) => (
          <G key={s} id={`DefeaterStatusChip.${s}`}><DefeaterStatusChip status={s} /></G>
        ))}
      </S>

      <S title="MnCount">
        <G id="MnCount.some"><MnCount m={2} n={3} /></G>
        <G id="MnCount.zero"><MnCount m={0} n={0} /></G>
      </S>

      <S title="SourceLink">
        <G id="SourceLink.primary"><SourceLink cite="Kusano et al. 2025" locator="Table 4" url="https://arxiv.org/abs/2505.01515" /></G>
        <G id="SourceLink.secondary"><SourceLink cite="UL 4600" locator="Clause 8" url="https://example.org/standard" secondary /></G>
      </S>

      <DataPatterns />
    </div>
  );
}
