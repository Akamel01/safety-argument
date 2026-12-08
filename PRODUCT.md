# Product

<!-- impeccable:product-schema 1 -->

Inferred from docs/i2p/j001-av-safety-case (spec, decision, plan) and CONTEXT.md; no interview was held (factory run, operator not asked). Anything marked `hypothesis` is unconfirmed.

## Platform

web

## Stack
Fixed by plan.md and ADR 0010: static Next.js export on Cloudflare Workers static assets; owner pages call a FastAPI service on the box. Component base is chosen at U4 by ADR.

## Users
- AV safety interviewer or hiring manager, on desktop, probing the candidate's safety-case reasoning (hypothesis, operator Q21).
- Recruiter, on a phone, skimming a portfolio link for a headline and its credibility in about 30 s (hypothesis, operator Q21).
- Owner: the operator, signed in with a Papyrus account, preparing for interviews and changing model parameters (operator, Q9/Q21).
- Guest: anyone without an account. Guests see the whole argument, methodology, sources and the published run, read-only.

## Product Purpose
An illustrative, machine-readable safety case (GSN v3, with a CAE view) for a hypothetical robotaxi fleet, built on public Waymo figures. It shows methodology, sources, calculations, results and rationale. It is a portfolio piece for a road-safety PhD targeting AV safety roles. Success: an interviewer can probe it in depth and answer most probe questions from the site; a recruiter gets the headline on one phone screen.

## Positioning
One branch (collision rate against a human benchmark) is developed down to a reproducible hierarchical Bayesian run; the other three branches are deliberately flagged undeveloped. Confidence is shown as a defeater ledger and counts (m|n), never as a score. Every number traces to a cited source or a run id.

## Operating Context
Reading is the main mode (desktop for interviewers, phone for recruiters). The owner panel is an operate surface: change parameters, start a run, compare with the published run, publish, view the draft diff. Guests never reach the API; the public site is static and works when the box is down.

## Capabilities and Constraints
- Release R1: public site. Release R2: owner panel, Papyrus sign-in, draft diff.
- Terms are fixed in CONTEXT.md. UI text lives only in `web/copy/*.ts`, and holds no digits except years and a short list of standard names (AC-13).
- Locales: en only. WCAG 2.2 AA. Chromium, WebKit, Firefox. Lab LCP at most 2.0 s (spec).
- Guest pages set no cookies and request only static assets from the site origin.

## Brand Commitments
Papyrus project: Crown logo and the eight living-mark states are fixed inputs; brand tokens come from papyrus-home `public/brand/`. Public copy does not present AI as the product's claim.

## Evidence on Hand
Public figures only (Kusano et al. 2025, Scanlon et al. 2024, NHTSA SGO), each cited in the sourced inputs. Absent, and not to be invented: any company safety case, logos, evidence for the architectural and behavioral branches, user research, testimonials.

## Product Principles
1. Honest about gaps: undeveloped branches and open doubts are shown plainly, not hidden.
2. Traceable: no number without a source link or a run id.
3. Headline first, depth on demand: the first screen serves the recruiter, the drill-down serves the interviewer.
4. Counts and lists, not scores: confidence is m|n plus the residual-doubt list.
5. The owner panel is small and obvious; guests are never shown controls they cannot use.

## Accessibility & Inclusion
WCAG 2.2 AA. Every control reachable by keyboard with visible focus (AC-35). Status never conveyed by colour alone. Phone targets at least 44 px.
