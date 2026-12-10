# UI brief: AV safety case (job j001)

UI scale: M

Why M: 11 screens, three roles (guest, signed-in non-owner, owner), public URL, with sign-in. English only.

| Item | Value |
|---|---|
| Surface mode | Read (public pages); Operate (owner panel, R2) |
| Platforms | Desktop 1280 (interviewers), phone 375 (recruiters). Range 320 to 1440 |
| Locales | en only |
| Accessibility | WCAG 2.2 AA (axe, keyboard pass, targets 24 px, 44 px on phone) |
| Browsers | Chromium, WebKit (incl. iOS Safari), Firefox: latest |
| Papyrus | yes: Crown, eight living-mark states, brand tokens from papyrus-home; auth via Papyrus account (ADR 0007, 0017) |
| Performance | Lab, Lighthouse mobile, median of 3: LCP ≤ 2.0 s, TBT ≤ 200 ms, CLS ≤ 0.1 (spec NFTs) |
| Stack | Static Next.js export; no cookies on guest pages; guests request no API URL (AC-34) |
| Releases | R1 public site. R2 owner panel, sign-in callback, draft. R1 ships without R2 routes |
| Product context | `PRODUCT.md` (repo root) |

## Rules carried into the UI
- Honest content: illustrative case on public data, not any company's case. Stated on the home page (AC-28).
- No invented numbers. Every figure is rendered from the snapshot; copy files hold no digits (AC-13).
- AI is not part of product copy. No book titles in copy.
- Terms from CONTEXT.md only; banned synonyms in `02-ia/voice.md`.
- Status is shown by words and an icon as well as colour: supported, unsupported, defeated.
- Living-mark states used only for run progress and loading (nearest existing state); no new animation.

## Open for the operator
1. Journeys J-1 to J-7 give no path to the methodology and sources pages (user stories 4 and 11 need them). Flows add alternate steps J-1.A1 and J-1.A2. Confirm, or add a journey.
2. Where argument coverage and ODD coverage appear (AC-24, AC-25 have no viewer criterion). Brief puts them in a Coverage section on the confidence page: hypothesis.
3. Signed-in non-owner: spec has no journey. Brief shows an "owner only" screen state with a sign-out link: hypothesis.
4. Sign-in return route is `/owner/callback`: the redirect URI registered in papyrus-home#91 (ADR 0017).
5. Claim URL shape `/claims/<claim_id>`, and CAE view as its own route: hypothesis, for shareable links.
6. LCP target: spec says lab ≤ 2.0 s; decision.md says "≤ 2.0 s p75" on mobile (field). Brief follows the spec (lab).
7. Brand grounds: operator.md names night lapis and papyrus cream; papyrus-home system.md decides dark glass shell (`--pa-bg`). Settle at U3.
8. Personas are hypotheses from decision.md; no user research exists.
