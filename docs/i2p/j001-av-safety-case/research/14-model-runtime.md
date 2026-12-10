# 14. Model runtime: where the time goes and what fixes it

Measured on the box (28 cores, shared with other jobs, load average 3 to 16), 2026-12-10, code at dd9e577 (`safetycase/model/` unchanged), `uv.lock` pins. Prototypes were scratch scripts outside the repo; nothing here changes the model. Logs are in `~/safety-argument-t12` on the box.

## Question
Why does a default run (3 spreads, 9 fits) take 1100 to 1464 s against the 120 s budget (SC-011), and which fix gets under it without changing results?

## Profile of one default run (1100 s wall, sequential, `cores=1`)
| Fit | 0.95 attempt | Retry at 0.99 | Divergences at 0.95 / final |
|---|---|---|---|
| any_injury@0 / @0.2 / @0.4 | 73 / 105 / 152 s | none | 0 / 0 |
| airbag@0 | 57 s | 93 s | 1 / 0 |
| airbag@0.2 | 76 s | 129 s | 1 / 0 |
| airbag@0.4 | 79 s | 137 s | 14 / 0 |
| serious@0 / @0.2 / @0.4 | 52 / 73 / 73 s | none | 0 / 0 |

- Compile and setup are negligible: a 1-tune, 1-draw call takes 0.3 to 0.9 s with a warm PyTensor cache. Nearly all time is NUTS sampling (4 chains one after another, 4,500 iterations each).
- The airbag cells fail the zero-divergence rule at 0.95 and are sampled twice. The three retries cost 359 s, a third of the run.
- Run to run, wall time moved between 1100 s and 1464 s with box load.
- Every default fit passes after at most one retry; every final divergence count is 0.

## Options (default = 3 spreads, 5 = spreads 0, 0.1, 0.2, 0.3, 0.4)
| Option | Default wall | 5-spread wall | Byte-identical to baseline | Recovery |
|---|---|---|---|---|
| Sequential (today) | 1100 to 1464 s | 1095 s, but the run FAILS diagnostics and stops after 7 fits | n/a | 8/9 intervals, 9/9 medians |
| (a) 9 parallel processes, `cores=1` per fit, same seed | 302 s | 546 s | Yes: default equals `a99268e7e39f`, 5-spread equals the sequential `eda8e78dad3f` (both bytes) | Unchanged (identical results) |
| (b) one graph per outcome via `pm.Data` sigma | 1380 s | 1975 s | No: spread 0 cells identical; 93 of 189 summary fields differ in the others, median differs up to 1.6%, a different set of cells retries | Spread-0 path untouched, so unchanged |
| (c) (a) + (b) | 591 s | 500 s | No, same differences as (b) | As (b) |

(b) and (c) ran partly while other jobs of mine shared the box, so their wall times are noisy; the conclusion does not depend on that, because compile time is under 1 s and (b) cannot remove it. (c) is slower than (a) for the same noise reason; do not compare them closely.

Findings:
1. The 120 s budget cannot be reached by (a) alone: the floor is the slowest fit, airbag@0.4, at 215 s sequential (300 s measured under load).
2. (b) buys nothing and breaks byte-identity (a changed graph changes the floating-point path, so NUTS takes a different trajectory). Drop it.
3. The 5-spread run is not a timing problem first. The sequential 5-spread run FAILS diagnostics: airbag@0.1 has 1 divergence even at 0.99, so the run stops at fit 7 and writes `failed: diagnostics` (1095 s was a failed run). With (b)'s different draws the same run passes, so this is a borderline cell, not a systematic fault. Under FR-059 any 5-spread run can fail by chance on the airbag cells.

## Recommendation
- Adopt (a): byte-identical, 3.6x faster on the default run. It needs a model-directory change (`safetycase/model/run.py`), so it goes to the operator for review as its own PR.
- To reach 120 s also run the 4 chains of each fit in parallel (`cores=4`; ticket T193 shows identical draws on this box). Not measured here. Projection: the slowest fit falls from about 215 s to about 55 s, but 9 fits x 4 chains is 36 processes on 28 cores, so expect 100 to 150 s; measure before promising it.
- Cut the retry cost: the airbag cells always retry, so starting them at 0.99 (or reparameterising) removes about a third of the work. Changing target_accept alters draws (a new baseline), so decide with the operator.
- Operator decisions: whether SC-011's 120 s and 300 s budgets stay as written or are re-set to measured figures (the worker kill at 600 s already sits between them), and how a 5-spread run that fails diagnostics by chance should behave.
