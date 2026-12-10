# Component base and argument-tree rendering

Component base: shadcn/ui on Radix primitives, styled with Tailwind from the DTCG tokens in `docs/ui/04-system/tokens/`. Icons: Lucide, 1.5 px stroke (papyrus-home system.md). No chart library, no toast library, no motion library.

Argument tree (challenge T13): plain nested semantic HTML, `<ul>` inside `<li>`, with CSS connector lines (as in the accepted direction C render). No graph library. Details:
- GSN and CAE views are the same list structure with different labels (node type and strategy block type). Context, assumption and justification items hang off their node as an "in context of" sub-list.
- Each claim is a link to `/claims/<claim_id>`; branches collapse with a button carrying `aria-expanded` (a native `<details>` is the fallback). It is not `role="tree"`: that role needs roving tabindex and arrow-key handling, and AC-35 wants plain Tab to reach every claim node.
- A node with several parents (if the case ever has one) renders in full once and as a "see also" link elsewhere. The case today is a tree.
- Why not a graph library: the argument is a tree of about 25 nodes; the home page must reach lab LCP 2.0 s on a static export; SVG or canvas nodes need hand-built keyboard order and text alternatives; the outline is what the operator picked (ADR 0019).
- Real need that would reopen this: a case with more than about 100 nodes, or shared sub-claims that make a tree misleading. Then add a separate "map" view next to the outline, never replace it.

Considered options
- shadcn/ui on Radix (chosen): the factory default; code is copied into `web/components/ui`, so tokens and variants are ours; Radix gives focus management for AlertDialog and Collapsible, the only complex widgets needed (publish confirm, branch collapse fallback).
- base-ui (the `pick-ui-library` pick for unstyled primitives): equally fine; no benefit here, and shadcn's copied components and docs are what builders and opencode models know best. Revisit if Radix maintenance stalls.
- React Aria: strong on i18n, dates and RTL. UI scale is M and en only, so no.
- Astryx: beta, React 19 only; the factory allows it only by ADR. No.
- Hand-rolled primitives: more code to keep accessible; the owner panel has a form and one dialog only, so a small set of shadcn parts is cheaper.
- Graph libraries (React Flow, D3, Cytoscape, Mermaid) for the tree: see above.

Not needed, per `pick-ui-library`: recharts (results are numbers in tables; AC-30), Sonner (inline status, no toasts), motion (no new animation), Virtuoso (lists are short; runs list is at most 100), cmdk.

shadcn parts allowed: Button, Card, Alert, AlertDialog, Input, Label, Table, Badge (base of the claim-status badge), Separator, Collapsible. Anything else needs an ADR.

Consequences: Tailwind is a build dependency; its theme reads the CSS variables generated from the tokens, so no raw colours in components (token lint, U8 a). Radix packages are kept to the four the parts above need.

Status: accepted by the orchestrator, 2026-12-09 (technical, not taste). To roll back, re-point the component imports in ticket 05.

Living-mark dependency: papyrus-home#37 and #42 (the Crown state library) are still open. Until #42 ships, the status component renders the static Crown (`public/brand/mark.svg`) with the state name as text, and no animation; the component API takes the state name so the library can be dropped in later.

Addendum (2026-12-10, orchestrator, operator absent): the ticket 05 primitives (Button, Link, Card, Notice, EmptyState, ErrorState, OfflineBanner, status badges) are plain React with native roles (`status`, `alert`) and Lucide icons. They need no Radix, and nothing uses Tailwind yet. Radix parts are added only when a component needs behaviour that native HTML lacks, such as a dialog, popover or tabs. Roll back by restoring "shadcn/Radix for all primitives" and porting the ticket 05 components.
