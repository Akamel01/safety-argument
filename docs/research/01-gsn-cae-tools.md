# 01 - GSN, CAE, SACM and tooling: facts for the data model

Researched 2026-12-02. Primary sources only. "GSN v3" = GSN Community Standard Version 3, SCSC-141C, May 2021 (PDF: https://scsc.uk/r1386.pdf?ref=1386&stream=1; the bare URL returns an HTML download stub, so use the `stream=1` form). Section numbers below are the standard's own ("1:2.1.5" style).

## 1. GSN Community Standard v3

### Elements (s1:2.1.1, Table 1:2-1)
Core: Goal (claim), Strategy (inference description), Solution (reference to an evidence item), Context, Assumption (intentionally unsubstantiated), Justification (rationale). Each has an identifier "unique within an argument module" (1:2.1.2, 1:4.2.2).

Decorators:
- Undeveloped (hollow diamond): goals and strategies only (Table 1:2-1).
- Uninstantiated: any element type (Table 1:3-2). Combined undeveloped+uninstantiated is allowed.
- Public (any of goal, solution, context, assumption, justification) and "to be supported by contract" (goals only, mutually exclusive with undeveloped) (Table 1:4-1).
- Off-diagram decorator (1:2.2.20).

Modular extension (1:4.2.1): Away Goal, Away Solution, Away Context, Away Assumption, Away Justification, Module Reference, Contract Reference. An away element copies the referenced element's id and exact text and names its module (1:4.2, Table 1:4-1). Away goals cannot be decomposed locally (1:4.3.2). Module reference and contract reference cannot occur inside a contract module (Table 1:4-1). Module interfaces and contracts are 1:4.6 and 1:4.7.

### Relationships (1:2.1.3, Table 1:2-2)
- SupportedBy permitted: goal->goal, goal->strategy, goal->solution, strategy->goal.
- InContextOf permitted: goal or strategy -> context, assumption, justification.
- Challenges (dialectic, Table 1:6-2): goal->any element, solution->any element, goal->any relationship, solution->any relationship.

### Compact allowed-link table (core)

| source \ target | Goal | Strategy | Solution | Context | Assumption | Justification |
|---|---|---|---|---|---|---|
| Goal | SupportedBy | SupportedBy | SupportedBy | InContextOf | InContextOf | InContextOf |
| Strategy | SupportedBy | no | no | InContextOf | InContextOf | InContextOf |
| Solution, Context, Assumption, Justification | no outgoing core links | | | | | |

Derived from Table 1:2-2: strategy->strategy, strategy->solution, solution->anything and context-type->anything are not listed, so they are not permitted.

### Well-formedness rules stated in the standard
1. Goal structure is a directed acyclic graph; multiple parents and children allowed. No direct or indirect self-support (SupportedBy) or self-context (InContextOf) (1:2.2.2).
2. Support is an indivisible inference: goal -> (strategy) -> goals. An ACP or challenge on the inference attaches to the whole; per-branch ACPs below a strategy are "ambiguous and should be avoided" (1:5.3.3, 1:6.3.12). To challenge a multi-goal inference, insert a strategy (1:6.3.12).
3. Context and assumptions apply to the whole supported sub-argument; justifications are local to the linked element (1:2.2.11, 1:2.2.13, 1:2.2.14).
4. Goal text is a proposition (noun phrase + verb phrase); solution text is a noun phrase (1:2.3.2, 1:2.3.4).
5. All instantiable elements must be removed or instantiated in a delivered argument (1:3.1.3).
6. Element ids unique per module; each module has its own namespace (1:4.2.2).
7. A "to be supported by contract" goal must not be decomposed in its host module (1:4.3.2).

Note: the standard does not define a numbered "well-formedness rule list". The above are the normative statements. Treat "SupportedBy chains must end in a Solution or an undeveloped/contract-supported goal" as a project-level completeness check, not a v3 rule.

### Confidence argument / ACP (s1:5)
An Assurance Claim Point (solid square, with id) flags that a separate confidence argument exists; "for each ACP there should exist a corresponding confidence argument" (1:5.1.1). ACPs decorate SupportedBy or InContextOf relationships (1:5.2.1) or reference-bearing elements such as solution and context (1:5.2.2). ACP ids are unique (1:5.2.3). The confidence argument may sit in the same module or another, and the ACP id may point to a goal, a document section or other unique reference (1:5.3.1-1:5.3.2).

### Dialectic extension (s1:6) - in v3
- Reuses Goal and Solution as challengers (Counter Goal, Counter Solution) plus a `Challenges` relationship (dashed, open arrow) and a "Defeated" status (cross) applicable to any element or relationship (1:6.2.2-1:6.2.7).
- A challenge may target any element or any relationship, including another Challenges relationship (1:6.3.5, 1:6.3.9, 1:6.3.13-14).
- Challenge the right aspect: evidence that is valid but misused should challenge the inference, not the solution (1:6.3.4).
- Counter claim is complete only once a supported counter-argument exists (1:6.3.8).

### Patterns (s1:3)
Multiplicity (solid ball, "n" or "0..x"), optionality (hollow ball), choice (diamond, "m of n") on relationships (Table 1:3-1); pattern definition fields (1:3.4). Not needed for a concrete AV case, but cheap to carry as `uninstantiated`.

## 2. CAE (Adelard / Bloomfield)

- Node types: claim, argument, evidence; subclaims; the argument node justifies why subclaims/evidence entail the parent, possibly with side-claims (Bloomfield and Rushby, "Assessing Confidence with Assurance 2.0", arXiv:2205.04522v4, s1.3; terminology note in Assurance 2.0 manifesto, arXiv:2004.10474v3, footnote 1: "claim" for GSN goal, "argument step" for the CAE argument). Assurance 2.0 adds assumption, comment, defeater, subcase node kinds (arXiv:2205.04522 s1.3).
- Five CAE blocks (s1.3, with probabilistic treatment in s3): evidence incorporation (s3.1), substitution and concretion (s3.2), decomposition (s3.3), calculation (s3.4). Substitution: a claim about one model/property justified by a claim about another (W and S imply C, s3.2). Concretion: abstract claim justified by a more concrete subclaim (s3.2). Decomposition: claim split over components, hazards, time etc., with a side-claim that the split is complete and disjoint (s3.3). Calculation: like decomposition but over numeric quantities via a formula (s3.4). Evidence incorporation: leaf step linking evidence to a claim (s2.2/s3.1).
- Original block paper: Bloomfield and Netkachova, "Building blocks for assurance cases", ISSRE workshops 2014 (record: https://openaccess.city.ac.uk/5121). Full text not retrieved; block definitions above come from the 2022-24 SRI report.
- Defeaters: Assurance 2.0 attaches a defeater node to the suspect node; unresolved ones become residual doubts (arXiv:2205.04522 s5, s6).

### GSN <-> CAE mapping (my reading, flagged as inference except where cited)
| CAE | GSN v3 |
|---|---|
| Claim / subclaim | Goal (cited: manifesto fn 1) |
| Argument / argument step | Strategy (cited: same fn; CAE "argument" = inference) |
| Evidence | Solution |
| Side-claim | Goal under the strategy, or Assumption/Justification (inference) |
| Assumption | Assumption |
| Defeater | Counter Goal + Challenges (inference; both dialectic) |
| Block type | no GSN equivalent; carry as `strategy.block` tag |

## 3. OMG SACM 2.x

- Current formal: SACM 2.2, formal/21-11-01, June 2021; machine-readable EMOF XML ptc/21-02-07 (https://www.omg.org/spec/SACM/2.2/About-SACM/). Spec PDF: https://www.omg.org/spec/SACM/2.2/PDF. A 2.4 beta is listed on the main page.
- Unification: RTF goals include improved GSN support and "harmonization of parts" (spec s1.5). Informative Annex A points to GSN and CAE mappings kept externally (Annex A.1: http://www.goalstructuringnotation.info/gsn-metamodel, A.2: Adelard standardisation page). Compliance points: Argumentation, Artifact, Assurance Case (mandatory), Terminology (s2).
- Argumentation classes (s11): Claim (s11.11), ArgumentReasoning (s11.12, ~GSN strategy), ArtifactReference (s11.9, ~Solution/Context), AssertedInference (s11.14, claim->claim, i.e. SupportedBy), AssertedEvidence (s11.15, source must be ArtifactReference), AssertedContext (s11.16, ~InContextOf), AssertedRelationship.isCounter flag (s11.13), ArgumentPackage with interfaces/bindings (s11.4-11.7, = module).
- `AssertionDeclaration` enum (s11.8): asserted, needsSupport (~undeveloped), assumed (~Assumption), axiomatic, defeated, asCited (~away goal).
- Export requirement: a node list with typed id/text; relationships as first-class objects with `source[1..*]`, `target[1]`, optional `reasoning` and `isCounter` (s11.13); packages for modules; an artifact/evidence layer separate from claims. Our YAML can be a flat id-keyed map and still round-trip, as long as relationships stay identifiable as objects when needed (for ACP/challenge targeting).

## 4. Tools

| Tool | Licence | Status | Input | Reuse? |
|---|---|---|---|---|
| gsn2x (github.com/jonasthewolf/gsn2x) | MIT (repo LICENSE.md) | Active: v4.3.1 released 2026-04-21, last push 2026-08-23, 44 stars | YAML | Yes, as format base and CLI checker/renderer |
| Isabelle/SACM (github.com/isabelle-utp/Isabelle-SACM) | none declared (GitHub API: no licence) | Last push 2020-11-10; York page https://cs.york.ac.uk/circus/CyPhyAssure/isacm.html | Isabelle theories | No (needs Isabelle; formal-proof focus) |
| AdvoCATE (NASA Ames) | not stated in sources found; a NASA 2025 list labels it "Open Source" with no licence | User guide v1.4 (ntrs.nasa.gov/citations/20220009664) | GUI / Eclipse-based | No (not obtainable as plain library) |
| CertWare (NASA) | NASA Open Source Agreement 1.3 (https://nasa.github.io/CertWare/license.html) | Last push 2016-06-26 | Eclipse/GSN models | No (dormant, Eclipse-bound) |
| D-Case Editor (github.com/d-case/d-case_editor) | EPL-1.0 (GitHub API) | Last push 2015-03-31 | Eclipse plug-in | No |
| Trusta (gitlab.com/TysonSir/Trusta, arXiv:2309.12941) | none stated (no LICENSE file at repo root) | GitLab activity 2024-12-23 | GSN to derivation tree, desktop app | Reference only |
| Clarissa/ASCE (Adelard / SRI) | Commercial/not OSS (SRI page: "available from Adelard") https://www.csl.sri.com/users/rushby/assurance2.0 | Active | CAE/GSN, GUI | No; use its method as conceptual reference |

I found no maintained Python library for GSN in a GitHub keyword search (empty top results), so a small in-house loader is warranted.

### gsn2x details (read from https://jonasthewolf.github.io/gsn2x/yaml_syntax.html, checks.html, basic_usage.html, ext_mod_info.html, ext_mod_distdev.html, standard_support.html and `examples/example.gsn.yaml`)
- Format: top-level map, key = element id, prefix gives type: G, S, Sn, C, A, J, CG, CSn (`nodeType` can override, values Goal, Strategy, Solution, Context, Assumption, Justification, CounterGoal, CounterSolution). `checks.md` V01 spells it `node_type`: docs disagree, test before relying.
- Per-element keys: `text` (required), `supportedBy`, `inContextOf` (lists of ids), `undeveloped: true` (mutually exclusive with supportedBy), `url`, `classes`, `acp`, `challenges`, `defeated`, `defeatedRelation`, layout keys (`rankIncrement`, `horizontalIndex`, `charWrap`), arbitrary extra keys used as "layers" (`layer1:` etc.).
- Module block: `module: {name, brief, additionalInformation, uses: [files], extends: [{module, develops: {G1: [G2]}}]}`. Away elements are generated automatically across files; ids must be unique across all modules.
- Checks (checks.html): V02 goal/strategy needs support or `undeveloped`; V03 undeveloped must have none; V04 link types valid (this is the table in section 1); V06 no self-reference; C03 refs exist; C04 no cycles; C01/C02 single root, must be a Goal; C08 all reachable; C07 ids unique; V09-V16/C12-C16 for ACP and dialectic.
- Outputs: SVG per module, complete and architecture views, `evidence.md` list; no HTML output, no JSON export documented (`--dump-yaml` and `--statistics` exist).
- Coverage of GSN v3 (standard_support.md): core full; confidence full; dialectic partial; modular partial (no module interfaces/contracts/public decorators); argument patterns unsupported.
- No JSON Schema in the repo `src/` listing; validation is hard-coded in Rust.

## 5. Recommendation

1. Notation: use GSN v3 core (Goal, Strategy, Solution, Context, Assumption, Justification) as the data model, with CAE block types as an optional tag on strategies. Reason: GSN v3 is the only one of the three with published, citable link rules (Table 1:2-2) and it maps one-to-one onto SACM (s11) for any later export. CAE blocks add reviewable "why this decomposition is sound" structure that GSN lacks; keep them as `strategy.block: decomposition|substitution|concretion|calculation|evidence_incorporation` plus `side_claim` goal link.
2. Format: follow gsn2x's YAML (id-keyed map, `text`, `supportedBy`, `inContextOf`, `undeveloped`, `acp`, `challenges`, `defeated`, `module:` block). Reason: MIT, active, covers core, ACP and dialectic, and means `gsn2x` can render and check our files unchanged as a second opinion. Only add namespaced extension fields (for example `x-evidence`, `x-block`) that gsn2x tolerates as arbitrary extra keys; verify with a test run (extra keys are used for layers, so they should pass, but that is unconfirmed).
3. Do not depend on gsn2x for the viewer: it outputs static SVG only. Build the web viewer from our own parser, but run `gsn2x -c` in CI as a conformance gate and for SVG fallback. Our JSON Schema must be written by us (none published); encode the allowed-link table from section 1 plus gsn2x checks V02, V03, V06, C01-C04, C07, C08.
4. Add checks beyond gsn2x: every Solution has an evidence reference (id, path/URI, version or hash); every ACP has a resolvable confidence goal (1:5.1.1); every defeated element has a challenger (gsn2x V10); strategy with `block` has a side-claim for decomposition/substitution.
5. Export: write a small YAML to SACM 2.2 JSON/XMI mapper later using the mapping in section 3 (Goal->Claim, Strategy->ArgumentReasoning on an AssertedInference, Solution->ArtifactReference + AssertedEvidence, Context/Assumption->AssertedContext or Claim with assumed, undeveloped->needsSupport, Counter*->isCounter). Not required for MVP.
6. Skip modules/away/contracts in v1: gsn2x does not implement interfaces/contracts either; a single-file case plus `module:` metadata is enough.

## Open items / unverified
- Original Bloomfield-Netkachova 2014 block definitions not read (paywalled/not retrieved); definitions taken from the 2022-24 SRI report.
- AdvoCATE licence and Trusta licence not found.
- gsn2x `nodeType` vs `node_type` doc discrepancy.
