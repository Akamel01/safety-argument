# Every argument element traces to standard clauses; titles only, with a verification level

Each GSN element, defeater and SPI carries `x-std`: a list of references, each with a standard, a clause number, a short title, a relation and a verification level.
- **Relations:** `addresses`, `partial` or `gap`.
- **Verification levels:**
  - `P`: read in the primary text.
  - `OP`: verified by the operator from their licensed copy.
  - `TOC`: table of contents or preview only.
  - `SECONDARY`.

The site gets a Standards view: one coverage matrix per standard, listing each relevant clause with the elements that address it, those that address it in part, and the gaps. It is generated from the case, so it cannot drift.

Standards in scope:
- ANSI/UL 4600 Ed. 3. The operator verifies the numbering in the UL Digital View; the Ed. 1 draft numbering stays marked until then.
- ISO 21448:2022. The operator holds a copy.
- ISO/TS 5083:2025 (TOC level).
- ISO 26262-2:2018 (the operator may obtain it).
- ISO 34503 and ISO 34502.
- SAE J3016, IEEE 2846, ISO/PAS 8800.
- The GSN Community Standard v3 and the UK Statement of Safety Principles (draft).

STPA (from the STPA handbook the operator holds) is the named method for the undeveloped architectural and behavioral branches, together with ISO 21448 clauses 6–9. A developed STPA slice is planned for R3.

Rules:
- Show the clause number and official title only. Never reproduce clause text from paywalled standards; a short paraphrase is allowed.
- Never write "conforms to" or "compliant with".
- The site states that this is an illustrative trace, not a conformance assessment (UL 4600 clause 17 is out of scope).
- A row marked `SECONDARY` shows its source. Rows marked `TOC` or `SECONDARY` that the operator has not checked by R1 release are labelled as such on the site.

Why: interviewers probe how an argument maps onto UL 4600 and SOTIF. The operator wants the analysis tied to clauses (2026-12-08). research/13 gives the map and its verification levels.

Considered options: a prose mapping on the methodology page only (it drifts from the case, and gaps are not computed); claiming alignment without clause numbers (unverifiable).

Status: accepted by the operator, 2026-12-08 (scope and STPA plan).
