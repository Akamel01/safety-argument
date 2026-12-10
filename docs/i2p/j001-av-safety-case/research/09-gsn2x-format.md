# 09 gsn2x format

Primary sources only. All URLs are on `main` of github.com/jonasthewolf/gsn2x (read 2026-12-08). Line numbers refer to that snapshot.

## Question

1. Exact YAML schema of gsn2x: element id prefixes and types, keys.
2. How does it represent the GSN v3 dialectic extension (challenges, defeated, counter-claims) and Assurance Claim Points (confidence argument)?
3. Does it reject, warn on, or ignore unknown keys (for example `x-defeaters`)? Parsing code.
4. CLI for check-only validation, exit codes, install method, latest version.

## Answer

### 1. Schema

File = YAML map; each top-level key is an element id; value is a map of attributes. Type comes from the id prefix, matched in this order (`src/gsn.rs` L417-430): `CG`, `G`, `CSn`, `Sn`, `S`, `C`, `A`, `J`. So: Goal G, Strategy S, Solution Sn, Context C, Assumption A, Justification J, Counter Goal CG, Counter Solution CSn. Id = prefix + arbitrary suffix (`G1`, `G-TopLevel`, `C_foo`). Case-sensitive, `startsWith`, so `Sx` is a Strategy, `Cx` a Context; `CG*` is checked before `G*`.
Any id with no known prefix needs an explicit `nodeType` (values: `Goal, Strategy, Solution, Justification, Context, Assumption, CounterGoal, CounterSolution`, enum `GsnNodeType`, `src/gsn.rs` L25-34). Otherwise error V01 (`src/gsn/validation.rs` L45-58).

Attribute struct `GsnNode` (`src/gsn.rs` L102-165, `rename_all = "camelCase"`):
- `text` (string, default empty; docs call it "mandatory" but code defaults it, `first.gsn.yaml` has elements without text)
- `supportedBy`, `inContextOf`, `defeatedRelation`: string or list of strings
- `challenges`: string (node id) or relation form (see below)
- `undeveloped` bool (mutually exclusive with `supportedBy`), `defeated` bool
- `classes` (list), `url` (string)
- `rankIncrement` (usize), `horizontalIndex` (`!relative N` or absolute: number/`last`), `charWrap` (u32)
- `nodeType`
- `acp` (map name to id or list of ids)
- flatten catch-all `additional` (see 3)
Key spelling is camelCase (`nodeType`, not `node_type`; the docs footnote in `doc/src/yaml_syntax.md` says `node_type` only in V01/V08 prose).
Module header: a document with `module:` info (`ModuleInformation`: `name` required, `brief`, `extends`, `uses`, `stylesheets`, `horizontalIndex`, `rankIncrement`, `charWrap`, plus flatten `additional`) is tried first in an untagged enum (`GsnDocument`, L478-483). Multi-file = modules, referenced via `extends`/`uses`; ids must be unique across modules (C07).
Dev and CLI per docs: `doc/src/yaml_syntax.md`.

### 2. Dialectic and ACP

Dialectic (`doc/src/ext_dialectic.md`; `examples/dialectic/first.gsn.yaml`): elements `CG*` (CounterGoal) and `CSn*` (CounterSolution); `challenges: <id>` on a CG/CSn marks an element as challenged; `defeated: true` on the challenged element; `defeatedRelation: <id>` marks one of its relations defeated; a challenge can also target a relation (`Challenge::Relation((from,to))`, `src/gsn.rs` L96-100, edge types L43-48). Counter claims are ordinary supportedBy trees under a CG (`CG1 supportedBy CG2 ... CSn1`). Checks: V10 defeated with no challenger, V12 non-counter element challenges, V13 defeatedRelation without relation, C12 challenged relation missing, V11 (opt-in `--warn-dialectic`) warns that dialectic is used.
Note: it models the standard's counter-goal/counter-solution + defeat marking. It has no separate "defeater" or residual-doubt element type beyond these.

ACP (`doc/src/ext_confidence.md`; `examples/confidence.gsn.yaml`): attribute `acp: {ACP1: S1}` or `{ACP3: [Sn2a, Sn2b]}`; name -> the element itself or directly related element(s) (supportedBy/inContextOf). Multiple per element. Check V09 if the ref is neither self nor a connected element. Only the ACP marker is drawn; the confidence argument itself (the assurance claim) is not a typed element. Model it as a separate GSN tree/module (docs say nothing more).

### 3. Unknown keys

Ignored silently, not rejected. `GsnNode` has no `deny_unknown_fields`; instead:

```rust
#[serde(
    flatten,
    deserialize_with = "deser_additional",
    skip_serializing_if = "BTreeMap::is_empty"
)]
pub(crate) additional: BTreeMap<String, String>,
```
(`src/gsn.rs` L157-162, same on `ModuleInformation` L453-458). `deser_additional` (L168-193) reads all leftover keys as `BTreeMap<String, Value>`, and on failure (`if let Ok(map)`) returns an empty map; non-string values are re-serialised with `serde_saphyr::to_string`. So `x-defeaters: [...]` inside an element is accepted, kept in `additional`, no warning. `additional` is consumed only for `--layer` output (`src/render.rs` ~L428); in the SVG, layer name selects an additional key to print. Not validated.
Caveat: an unknown key at the top level of the file is an element id, so `x-defeaters:` there fails V01 (unknown prefix) unless it has `nodeType`. Put custom data inside elements or in the module header.
Caveat: unknown attribute names that collide with typos of real ones (e.g. `supported_by`) are silently dropped too, no safety net. YAML parser is `serde_saphyr` (via Cargo deps).

### 4. CLI, exit codes, install, version

- `gsn2x -c <files>` (`--check`, `src/main.rs` L182-185): "Only check the input file(s), but do not output graphs." Default input `index.gsn.yaml`. `-x module` excludes a module from reference checks; `--extended-check` enables V08; `--warn-dialectic` enables V11. Usage text: `doc/src/basic_usage.md`.
- Exit code: `main() -> Result<()>` (L32). `output_messages` (L719-735) prints diagnostics to stderr, returns `Ok` when `errors == 0` (warnings alone print "Warning: N warnings detected." and exit 0), else `Err(anyhow!("N errors and M warnings detected."))` which Rust turns into exit code 1. No other distinct codes; no `--strict`/warnings-as-errors flag found. Missing default `index.gsn.yaml` also gives exit 1. Exit codes are inferred from Rust `main` semantics and code, not documented in the docs.
- Install: pre-built binaries on GitHub releases (README L21): `gsn2x-Linux`, `gsn2x-macOS`, `gsn2x-Windows.exe`. Cargo: crate `gsn2x`, Cargo.toml has `repository`/`documentation` fields (edition 2024, MIT); `cargo install gsn2x` is standard but the README does not state it, and crates.io could not be queried from this sandbox (not verified).
- Version: latest release/tag v4.3.1 (GitHub API releases/latest); `Cargo.toml` on main says 4.3.2 (unreleased).

## Sources

- https://github.com/jonasthewolf/gsn2x/blob/main/doc/src/yaml_syntax.md (prefix table, attribute table)
- https://github.com/jonasthewolf/gsn2x/blob/main/doc/src/ext_dialectic.md
- https://github.com/jonasthewolf/gsn2x/blob/main/doc/src/ext_confidence.md
- https://github.com/jonasthewolf/gsn2x/blob/main/doc/src/checks.md (V01-V13, C01-C12)
- https://github.com/jonasthewolf/gsn2x/blob/main/doc/src/basic_usage.md (CLI)
- https://github.com/jonasthewolf/gsn2x/blob/main/examples/dialectic/first.gsn.yaml
- https://github.com/jonasthewolf/gsn2x/blob/main/examples/confidence.gsn.yaml
- https://github.com/jonasthewolf/gsn2x/blob/main/src/gsn.rs (L25-34, 96-165, 168-193, 417-430, 453-483)
- https://github.com/jonasthewolf/gsn2x/blob/main/src/gsn/validation.rs (L45-58)
- https://github.com/jonasthewolf/gsn2x/blob/main/src/main.rs (L32, 72-96, 182-185, 719-735)
- https://github.com/jonasthewolf/gsn2x/blob/main/README.md (L21), Cargo.toml (version 4.3.2)
- https://api.github.com/repos/jonasthewolf/gsn2x/releases/latest (v4.3.1)

## Confidence

High: prefixes, attribute list, flatten/ignore behaviour, ACP and dialectic keys, `-c` flag, error to exit 1 path (read from code). Medium: exact exit code value (derived from Rust semantics, not run; tool not installed per instructions); cargo install availability (not verified); text attribute "optional in code" (code default, docs say mandatory).

## Decisions this affects

- Use `gsn2x -c` in CI as the structural gate (exit 1 on errors; warnings pass, so parse stderr for "Warning" if warnings must fail). Pin a release binary (v4.3.1), do not rely on cargo.
- Encode defeaters as `CG`/`CSn` + `challenges` + `defeated: true`, not custom keys.
- Custom metadata (`x-defeaters`, traceability ids, ASIL/evidence refs) may live as extra keys inside elements: ignored, not validated, so a separate validator must check them. Do not put them at file top level.
- ACPs are markers only; model confidence arguments as separate goals/module.
- Avoid ids with unknown prefixes; use `nodeType` plus `--extended-check` if non-standard ids are needed.
- Typos in attribute names are silently ignored; add our own schema lint on top.
