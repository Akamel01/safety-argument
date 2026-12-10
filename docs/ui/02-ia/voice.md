# Voice

Plain, short English. State what is so, then what to do. No marketing words. No AI wording: AI is not the claim. No book titles. No digits in copy files except four-digit years and the allowed names ("GSN v3", "UL 4600", "ISO 21448", "ISO 34503", "ISO/TS 5083", "SCSC-141C", "2.0"); every other number comes from the snapshot through a placeholder such as `{count}` (AC-13).

Be honest: this is an illustrative case on public data, not any company's safety case. Gaps are shown as deliberate ("undeveloped"), not hidden or apologised for.

Errors and empty states: say what happened, then what to do. Never blame the visitor.

## Terms (from CONTEXT.md)
Use exactly these. Defined in CONTEXT.md.

| Use | Meaning in one line |
|---|---|
| safety case | Structured argument, supported by evidence, that a system is acceptably safe |
| claim | A proposition the argument asserts (GSN goal) |
| top claim | The single root claim |
| strategy | The reasoning step that splits a claim into sub-claims |
| evidence | An artifact a claim cites (GSN solution) |
| context, assumption, justification | As defined in CONTEXT.md |
| undeveloped | Deliberately not yet supported |
| supported by, in context of | The two GSN relations |
| CAE view | The same argument in Claims, Arguments, Evidence notation, with block types |
| defeater (rebutting, undermining, undercutting) | A recorded reason to doubt part of the argument |
| defeater status: eliminated, open, residual | As in CONTEXT.md |
| defeater ledger | The list of every defeater |
| Baconian confidence, m\|n | Eliminated out of identified defeaters; a count, not a probability |
| residual doubt | Defeaters still open or accepted as residual; always a list |
| claim status: supported, unsupported, defeated | Computed result for each claim |
| argument coverage, ODD coverage, defeater coverage | The three coverage measures |
| ODD, ODD subset | Operational design domain; one city |
| fleet | The hypothetical robotaxi fleet (not Waymo's) |
| rider-only miles | Exposure for the fleet |
| human benchmark | Human-driver crash rate for the same outcome level and ODD subset |
| outcome level | any-injury, airbag deployment, serious injury or worse |
| rate ratio (RR) | Fleet rate divided by human benchmark rate |
| acceptance criterion | Rule that decides if a rate-ratio claim is supported |
| benchmark spread | Stated uncertainty around a benchmark value |
| miles needed | Further rider-only miles needed to meet the criterion |
| run, published run | One model execution; the run guests see |
| release, draft | A git tag of the case; main compared with the last release |
| SPI, leading SPI, lagging SPI | Safety performance indicators |
| VRU, risk transfer | Vulnerable road user; shift in crash mix toward VRUs |
| guest, owner, control panel | Roles and the owner area |

"Operator" is project vocabulary for the person building this; in UI copy always say "owner".

## Banned synonyms
From the _Avoid_ lines in CONTEXT.md. The word on the left must not appear in copy where the term on the right is meant.

| Banned | Use instead |
|---|---|
| safety report, VSSA | safety case |
| requirement, objective | claim |
| argument (to mean a strategy) | strategy |
| proof | evidence |
| data (before a claim cites it) | evidence, or the named input |
| TODO, missing | undeveloped |
| risk, issue, counter-argument (to mean a defeater) | defeater |
| confidence score, confidence percentage | Baconian confidence, m\|n |
| human baseline | human benchmark |

"Argument" is allowed for the whole structure (nav item "Argument"). "Risk transfer" and "collision risk" are fixed terms and allowed.

## Status words
Every status is shown as a word and an icon, never colour alone: supported, unsupported, defeated; eliminated, open, residual; undeveloped.
