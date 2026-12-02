# 05 - Human benchmark data and comparison methods

Scope: public data only. Status flags: [V] read in primary source this session; [S] secondary/search snippet, verify before citing; [D] my own derivation.

## 1. Scanlon et al. 2024 (benchmarks)

Source: arXiv 2312.13228v2, https://arxiv.org/html/2312.13228v2 (accepted, Traffic Injury Prevention). [V]

- Data (all 2022): national CRSS (non-fatal) + FARS (fatal) + FHWA VM-2/VM-4 miles; Maricopa County ADOT crash census; SF and LA counties from SWITRS with Caltrans mileage (Table 1).
- Austin is NOT in this paper. Austin/Atlanta/freeway benchmarks: Scanlon et al., "From Stoplights to On-Ramps", arXiv 2508.19425 (abstract only read; values per city not extracted). [V abstract]
- Seven outcome levels: any property damage or injury; police-reported; any-injury-reported; tow-away; airbag deployment; suspected serious injury+; fatal.
- Adjustments: (a) underreporting: Blincoe et al. 2023 (about 60% PDO and 32% non-fatal injury crashes unreported) vs Blanco et al. 2016 (84% PDO); fatal assumed fully reported; tow-away, airbag, serious+ unadjusted. (b) Road type: interstates/freeways excluded; surface-street rates 10% (Maricopa) to 33% (SF) above all-road. (c) Vehicle type: passenger vehicles only (+4% national, +4% SF, +7% LA, ~0 Maricopa).
- Reports no confidence intervals on benchmarks (treats human VMT/crash counts as fixed). Table 3 = VMT needed by fictive ADS rate (25% of benchmark: 5.4M miles; 75%: 61.9M miles; full table not read).
- Known caveats (Appendix A.5, A.2.1, A.6): SWITRS PDO underreporting and agency-inconsistent; national data includes "other freeways"; post-2020 rate shift.

Table 2 (surface streets, passenger vehicles, per million miles; fatal per billion) [V]:

| Outcome | National | Maricopa | SF | LA |
|---|---|---|---|---|
| Any PD or injury, Blincoe-adj | 8.94 | 9.43 | 10.49 | 6.84 |
| Any PD or injury, Blanco-adj | 19.8 | 21.0 | 17.6 | 13.8 |
| Police-reported | 4.10 | 4.31 | 5.86 | 3.39 |
| Any-injury-reported, unadj | 1.21 | 1.24 | 3.98 | 1.54 |
| Any-injury-reported, Blincoe-adj | 1.76 | 1.81 | 5.82 | 2.26 |
| Tow-away | 1.78 | 2.04 | 2.73 | 1.55 |
| Airbag deployed | 0.97 | 1.32 | 1.79 | 1.17 |
| Suspected serious injury+ | 0.11 | 0.10 | 0.31 | 0.15 |
| Fatal (per billion mi) | 18.0 | 24.2 | 39.5 | 23.5 |

## 2. Kusano et al. and Waymo Safety Impact hub

**Kusano et al. 2025**, "Comparison of Waymo Rider-Only crash rates by crash type to human benchmarks at 56.7 million miles", Traffic Injury Prevention; PubMed https://pubmed.ncbi.nlm.nih.gov/40378124/ ; preprint https://arxiv.org/abs/2505.01515 (manuscript PDF read: Tables 2-4). [V]
- 56.700M RO miles through Jan 2025: Phoenix 31.159, SF 18.260, LA 6.448, Austin 0.834 (Table 2 text).
- Counts (Table 3, all locations): any-injury-reported 48; airbag 18; suspected serious injury+ 2.
- Rate comparison (Table 4, all locations, dynamic benchmark, mileage-blended): any-injury 0.85 vs 4.04 IPMM (-79%, CI -85% to -71%); airbag 0.32 vs 1.69 (-81%, -90% to -69%); serious+ 0.04 vs 0.24 (-85%, -99% to -39%).
- Method: Clopper-Pearson limits for the ratio of two Poisson rates (Nelson 1970, App. I), same as Kusano 2024 (7.1M-mile paper). Benchmark = Scanlon 2024 (Blincoe-adjusted for any-injury) with "dynamic" spatial reweighting to where Waymo drives. Counts crashed vehicles, regardless of fault. LA not significant (limited miles).

**Waymo hub** https://waymo.com/safety/impact/ [V, page labelled "through June 2026"]
- 271.3M RO miles (Phoenix 92.121, SF Bay 82.421, LA 67.098, Austin 21.064, Atlanta 8.624).
- All-location IPMM Waymo vs human: serious injury+ 0.01 vs 0.21; any injury 0.67 vs 3.77; airbag any vehicle 0.29 vs 1.61; airbag Waymo vehicle 0.05 vs 1.06.
- Fewer-crash counts vs benchmark: serious+ 55; airbag 357; injury 841; pedestrian injury 87; cyclist 56; motorcycle 36.
- CIs: Poisson exact for IPMM; Clopper-Pearson for percent reduction; numeric bounds only in charts (the CSV3 file should carry them; not downloaded).
- Benchmarks: Scanlon 2024 / Kusano 2025, surface streets, passenger vehicles, spatially reweighted (Chen et al. 2024); any-injury includes 32% underreporting adjustment; serious and airbag not adjusted. About 41% of SGO collisions had Delta-V under 1 mph.
- Downloads (all under https://storage.googleapis.com/waymo-uploads/files/documents/safety/safety-impact-data/): CSV1 RO miles per location; CSV2 crashes with SGO ID and outcome group; CSV3 counts and benchmark comparisons; CSV4 miles and benchmark crashes by S2 cell; release notes PDF (exact file names are on the hub page, e.g. "CSV1 - RO Miles per Location 202009-202606-2022benchmark.csv").
- Licence: none stated on the page (only (c) Waymo LLC and a link to general Terms). Treat as "no explicit open licence": cite, do not redistribute wholesale; ask or check Terms before republishing raw CSVs. Releases are versioned by period and benchmark year, so pin the file name in the evidence record.
- Independence: all Waymo-authored. Crash IDs in CSV2 join to NHTSA SGO, so counts are independently auditable.

## 3. Swiss Re + Waymo liability claims (Di Lillo, Gode, Zhou, Scanlon 2024)

Source: https://waymo.com/research/do-autonomous-vehicles-outperform-latest-generation-human-driven-vehicles-25-million-miles/ (abstract/summary only; full PDF not read). [V summary, S for method]
- 25.3M fully driverless miles; third-party liability claims (property damage and bodily injury) vs Swiss Re book of 500,000+ claims / 200B+ miles (Swiss Re figures from secondary coverage [S]).
- Results: 9 PD claims vs 78 expected; 2 BI claims (both open) vs 26 expected. Reductions vs overall population: PD -88%, BI -92%; vs latest-generation (2018-2021) vehicles: PD -86%, BI -90%. No CIs on the summary page.
- Method details (exposure adjustment, GLM/regression for zip code and vehicle age, Poisson CIs) not verified; read the PDF before use. Claims are a liability-based, fault-flavoured outcome, different from crash counts. Open claims may develop upward.

## 4. NHTSA Standing General Order (SGO 2021-01)

Sources: data dictionary https://static.nhtsa.gov/odi/ffdd/sgo-2021-01/SGO-2021-01_Data_Element_Definitions.pdf [V]; programme page https://www.nhtsa.gov/laws-regulations/standing-general-order-crash-reporting (403 to the fetch tool; open in a browser). [S]
- Access: public CSVs, split into ADS, ADAS (L2) and OTHER; monthly release (~15th); change log shows releases through Oct 2026. Exact CSV file URLs not confirmed; take from the programme page. Archive 2021-2025 data and third-amendment (from June 2025) data are separate.
- Fields (data dictionary, ~116+): Report ID, Report Version, Reporting Entity, Report Type, Same Incident ID (#40), Crash With (#72), Highest Injury (#73), plus airbag, tow, roadway type, speed, narrative, ODD status.
- Limitations stated by NHTSA: data may be incomplete or unverified; same crash may have multiple reports (dedupe via Same Incident ID, latest Report Version); not normalized; CBI redactions (version, ODD status, narrative) and PII redactions; reporting requirements differ for ADS vs L2. Reports of 2025-07-24 and 2026-06 corrected missing records. No exposure or miles in SGO: miles must come from the operator (Waymo hub CSV1). Third amendment (2025) narrowed some reporting [S]; thresholds differ by period, so filter to a consistent regime.

## 5. Statistical methods and critiques

- **Poisson rate ratio**: for counts x_A, x_B and miles m_A, m_B, condition on total n = x_A + x_B; x_A ~ Binomial(n, p), p = (r m_A)/(r m_A + m_B); Clopper-Pearson on p, transform to r (Nelson 1970). Used by Kusano 2024/2025 [V]. If benchmark rate is treated as known (Scanlon gives no CI), use exact Poisson (chi-square) CI on the ADS count and divide by benchmark; state that benchmark uncertainty is excluded (a limitation to carry in the argument).
- **Bayesian gamma-Poisson** [D, standard]: rate ~ Gamma(a0, b0), posterior Gamma(a0 + x, b0 + m); report P(rate_ADS < k * benchmark). With zero events the posterior depends heavily on the prior: show Jeffreys (a0 = 0.5) and flat prior side by side.
- **RAND (Kalra & Paddock 2016, Transp. Res. A 94:182-193)** [V from PDF]: success-run bound n = ln(1-C)/ln(R). 1.09 fatalities per 100M miles (32,719 in 2013) needs 275M failure-free miles at 95%; the paper uses 77 injuries per 100M miles as the injury rate; the full paper says "hundreds of millions to hundreds of billions" of miles to demonstrate reliability including comparative claims (my zero-failure checks: 20% better = ~344M failure-free miles [D]; precise rate within 20% needs ~100 events [D, normal approx]). The 11-billion-mile figure from memory was NOT verified; do not cite it without reading Table 2 of the paper.
- **Few-event credibility**: serious+ has 2 events in 56.7M miles (Kusano) and the hub's 0.01 IPMM rests on a handful of counts; CI upper limits (not points) must drive the claim; claim on lower-severity outcomes (any-injury, airbag) where counts are 10s-100s, and treat fatal as unassessable (human fatal rate 18-40 per billion miles needs ~100M+ miles per single expected event).
- **Critiques**: Goodall's benchmark paper (2021; engrxiv.org/preprint/download/1802/3663, secondary summary only [S]) argues claimed benefits shrink after adjusting for vehicle age and active-safety features, driver age, and road type; average human rate includes drunk/distracted drivers. Koopman (CMU) argues averages do not guarantee acceptability across conditions. Confounders to document in the argument: ODD match (surface streets only; weather; time of day), fleet vehicle age/ADAS (hub compares to all passenger vehicles; Swiss Re adds a latest-gen benchmark), reporting thresholds (SGO reports even Delta-V under 1 mph crashes; police reports are not filed for such crashes; hence the 32% underreporting factor and the choice of airbag/serious+ as less-biased outcomes), at-fault vs any involvement, vehicle- vs crash-level counting, vendor-authored analysis, sparse Austin/Atlanta/LA human data, post-2020 rate drift.

## 6. Human baseline sources (brief)

- NHTSA CRSS (sampled police-reported crashes; national) and FARS (census of fatal crashes): https://www.nhtsa.gov/research-data/crash-report-sampling-system-crss ; datasets index https://www.nhtsa.gov/node/102181. US government work, public domain (confirm per file). Miles from FHWA Highway Statistics VM-2/VM-4.
- State sources used by Scanlon: ADOT crash census (AZ), SWITRS (CA, via UC Berkeley/CHP; usage terms apply), TxDOT CRIS (TX). Check each state's data-use terms.
- SHRP2 NDS via Blanco et al. 2016 (VTTI; https://vtechworks.lib.vt.edu/handle/10919/64420): NDS-based police-reportable rate, and 84% PDO underreporting factor used by Scanlon. Reported figures conflict across secondary sources (4.2 national, 8.2/5.8 SHRP2) [S]; read the report. Raw SHRP2 NDS data carry human-subject restrictions (VTTI/TRB data use licence, IRB/privacy); use only published aggregate rates.

## Candidate data inputs

| # | Source | Metric | Value | Units | Exposure | URL | Licence/terms |
|---|---|---|---|---|---|---|---|
| 1 | Scanlon 2024 T2 | Any-injury-reported, Blincoe-adj, Maricopa/SF/LA | 1.81 / 5.82 / 2.26 | per M mi | 2022 county VMT, surface, passenger veh | arxiv.org/html/2312.13228v2 | arXiv; cite |
| 2 | Scanlon 2024 T2 | Airbag deployed, Maricopa/SF/LA | 1.32 / 1.79 / 1.17 | per M mi | same | same | same |
| 3 | Scanlon 2024 T2 | Serious+ Maricopa/SF/LA | 0.10 / 0.31 / 0.15 | per M mi | same | same | same |
| 4 | Scanlon 2024 T2 | Police-reported / tow-away national | 4.10 / 1.78 | per M mi | national 2022 | same | same |
| 5 | Scanlon 2025 (2508.19425) | Freeway + surface benchmarks incl. Austin, Atlanta | not extracted | per M mi | state/city VMT | arxiv.org/abs/2508.19425 | arXiv |
| 6 | Kusano 2025 T3/T4 | Waymo counts 48 / 18 / 2 (injury/airbag/serious+) | 0.85 / 0.32 / 0.04 | per M mi | 56.7M RO mi to Jan 2025 | pubmed.ncbi.nlm.nih.gov/40378124 | journal; cite |
| 7 | Waymo hub | Waymo and benchmark IPMM by outcome, city | 0.67/3.77, 0.29/1.61, 0.01/0.21 | per M mi | 271.3M RO mi to Jun 2026 | waymo.com/safety/impact | no licence stated |
| 8 | Waymo hub CSV1-4 | miles, crash list with SGO IDs, counts, S2 benchmark | files | counts, miles | by city and month | storage.googleapis.com/waymo-uploads/... | no licence stated |
| 9 | Swiss Re/Waymo 2024 | Claims PD / BI vs expected | 9 vs 78 / 2 vs 26 | claims | 25.3M mi | waymo.com/research/do-autonomous-... | cite; PDF not read |
| 10 | NHTSA SGO CSVs | Fleet crash reports (ADS) | n/a | reports | none | nhtsa.gov SGO page | US gov public; redactions |
| 11 | RAND 2016 | Fatal 1.09; injury 77 per 100M mi; 275M mi at 95% | as stated | per 100M mi | 2013 US | rand.org/pubs/research_reports/RR1478.html | RAND; cite |
| 12 | CRSS / FARS + FHWA VM | National benchmark inputs | files | counts, VMT | national | nhtsa.gov CRSS page | public |
| 13 | Blanco 2016 | PDO 84% underreporting; NDS rates | verify | per M mi | SHRP2 NDS | vtechworks.lib.vt.edu/handle/10919/64420 | aggregate only; raw NDS restricted |

## Gaps to close before implementation
Read PDFs: Swiss Re paper, Scanlon 2025 (Austin/Atlanta values), RAND Table 2/Figure 1, hub release notes and CSV3 (CIs); confirm SGO CSV URLs and Waymo Terms for data reuse.
