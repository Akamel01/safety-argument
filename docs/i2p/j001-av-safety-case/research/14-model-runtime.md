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
| (a) 9 parallel processes, `cores=1` per fit, same seed | 302 s | 546 s | Yes: default equals `a99268e7e39f (superseded by 4cfdc2024f11 in Round 3)`, 5-spread equals the sequential `eda8e78dad3f` (both bytes) | Unchanged (identical results) |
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

## Round 2: cores=4 per fit, no-retry start, and the cause
Same box and code. Box was idle (load 1.4) for these runs. 9 workers x 4 chains = 36 processes on 28 cores: oversubscribed, so per-fit times shrank only 1.2 to 1.6x, not 4x.

| Run (9 parallel processes) | Default wall | 5-spread wall | Divergences | Result vs baseline | Recovery |
|---|---|---|---|---|---|
| (a) `cores=4`, start 0.95 | 176 s | 298 s (FAILS diagnostics, airbag@0.1) | airbag cells 1, 1, 14 at 0.95, 0 after retry | byte-identical to `a99268e7e39f`; 5-spread byte-identical to the sequential `eda8e78dad3f` | unchanged |
| (a) `cores=4`, start 0.99 (no retry) | 181 s | 294 s (still FAILS, airbag@0.1) | 0 in all 9 default fits; 1 at airbag@0.1 | not identical: 101 of 189 summary fields differ, 3 of 9 claims identical, medians within 1.8%, p(RR<1) within 0.004 | 8/9 intervals (airbag.phoenix [0.201, 0.229] vs 0.2), 9/9 medians |
| (a) `cores=1`, PyTensor NUMBA mode, start 0.95 | 19 s (sum of fit times 84 s) | 35 s (FAILS, airbag@0.1) | 1 retry in 9 fits (airbag@0.2); 0 final | not identical: 124 of 189 fields differ, medians within 2.0%, p within 0.003 | 8/9 intervals (airbag.phoenix [0.202, 0.229]), 9/9 medians |

airbag@0.1 (5-spread): 5 divergences at 0.95 and 1 at 0.99 in the default mode (same with `cores=1`); 2 at 0.95 and 1 at 0.99 under NUMBA. It is a persistent borderline cell, not fixed by a retry.

Cause of the 12x: the box has no `g++` (`which g++ gcc cc` finds nothing). PyTensor warns "g++ not detected ... will default to Python. Performance may be severely degraded" and runs the whole model in its Python fallback. One fit (any_injury@0.4, `cores=1`) takes 152 s that way and 17 s with `compile_kwargs={"mode": "NUMBA"}`. `numba 0.63.0b1` is already in `uv.lock` through PyMC, so this adds no dependency. Installing g++ needs root rights, which were not used. Any host without `g++` shows the same warning.

Revised recommendation:
1. Run sampling in NUMBA mode (or have the operator install g++ on the box) before anything else: it alone is about 9x. With the nine fits in parallel the default run is 19 s and the 5-spread run 35 s, far inside both budgets. Sequential NUMBA is about 84 s by the sum of fit times (not measured as one process), also inside 120 s, so the parallel step is optional.
2. Results change (a different compute path moves the floating point): a new baseline run and a new determinism check are needed. Recovery stays 8/9 and 9/9.
3. Skip `cores=4` and the 0.99 start: oversubscription limits the first, and the second changes draws for a modest gain.
4. The 5-spread run still fails diagnostics at airbag@0.1 whatever the speed. That needs an operator decision (a looser rule for a single divergence, a reparameterisation, or a narrower spread grid); the slowness was hiding it.

## Round 3: g++ installed
The operator installed g++ 13.3 on the box (decision 1, 2026-12-10). No model change, no NUMBA. The PyTensor compile cache was cleared first, and no "g++ not detected" warning appears in any run. All runs are sequential, `cores=1`, `target_accept` 0.95 with one retry at 0.99, as the code does today. Code was 19dd255 for the first two rows and 9236745 (test change only) after.

| Run | Wall | Fit times | Divergences | Run id / status |
|---|---|---|---|---|
| Default (3 spreads), first, cold C cache, box lightly loaded | 97 s | 4 to 9 s each | 5 fits hit 1 to 2 divergences at 0.95, 0 after retry | 40c581f62510, ok |
| 5 spreads, same session | 70 s | 5 to 11 s each | airbag@0.1 still diverges after the retry | 817c4523acb2, failed: diagnostics (expected, decision 2) |
| Default, inside `gate.sh slow` | 123.0 s | n/a | 0 final | 4cfdc2024f11, ok |
| 5 spreads, inside `gate.sh slow` | 128.7 s | n/a | airbag@0.1 | a8c8aadbe110, failed: diagnostics |
| Default, alone, box busy | 152.5 s | n/a | 0 final | 4cfdc2024f11, ok |

The 12x gap is gone (about 1100 s before). The box is shared: load average was 14 to 19 for the last two default runs (other jobs), and wall time moved from 97 s to 152 s on identical code and draws. The default run sits near the 120 s budget and fits only when the box is quiet; the 5-spread run (70 to 129 s) fits 300 s every time. T066 and T067 stay unticked for the operator to decide the SC-011 budget.

Baseline: the new default run is NOT byte-identical to `a99268e7e39f` (the C backend moves the floating point). 171 of 297 numeric leaves differ; the largest median change is 1.87% and the largest p(RR<1) change is 0.0013. The baseline is regenerated as `data/runs/4cfdc2024f11.json` and the old file is removed. Two runs at one commit give identical bytes (determinism test passes, 11161 bytes).

Slow tests (`scripts/gate.sh slow`, 742 s): determinism pass, cores=1 vs cores=4 identical claims pass, recovery pass (ci95 contains truth 8/9, median within 15% 9/9), 5-spread runtime pass (128.7 s, status failed: diagnostics as expected), 3-spread runtime FAIL (123.0 s against 120 s, box busy).
