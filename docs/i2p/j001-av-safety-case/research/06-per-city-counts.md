# 06 Per-city counts and benchmarks (Phoenix, San Francisco, Los Angeles)

Researched 2026-12-08. Primary sources only.

## Question

For Phoenix (Maricopa County), San Francisco and Los Angeles, what published figures exist for (a) Waymo rider-only (RO) miles per city and (b) Waymo crash counts per city at three outcome levels (any-injury-reported, airbag deployment in any vehicle, serious-injury-or-worse), in Kusano et al. 2025 (56.7M RO miles) and in the headline text of waymo.com/safety/impact? What human benchmark rates per million miles do Scanlon et al. 2024 and its 2025 update give for the same three outcome levels and locations?

## Answer

Kusano et al. 2025 publishes all three cells per city: miles (Table 3 text), counts (Table 3) and benchmark IPMM (Table 4 and A4). The benchmarks there are Scanlon 2024 benchmarks after dynamic adjustment, so they differ from the static Scanlon 2024 Table 2 rates. waymo.com/safety/impact headline text gives per-city miles only (through June 2026); it gives no per-city crash counts. No separate Scanlon "2025 update" paper was found; the 2025 benchmark refresh is the dynamic-adjusted benchmark inside Kusano 2025 (CSV supplement, not downloaded).

IPMM = incidents (crashed vehicles) per million miles. Kusano window: through January 2025. Counts are Waymo RO events.

| City | Outcome | Fleet count (Kusano T3) | Miles (M) | Benchmark rate, Kusano T4/A4 (dynamic-adj.) | Benchmark rate, Scanlon 2024 T2 (static, surface streets) | Source locator |
|---|---|---|---|---|---|---|
| Phoenix | Any-injury-reported | 24 | 31.159 | 2.09 (Blincoe-adjusted); ADS 0.77 | 1.24 observed; 1.81 Blincoe-adjusted | Kusano T3 p11, T4 p12, miles text p11; Scanlon T2 |
| Phoenix | Airbag deployment | 8 | 31.159 | 1.42; ADS 0.26 | 1.32 | same |
| Phoenix | Serious injury+ | 0 | 31.159 | 0.12; ADS 0.00 | 0.10 | same |
| San Francisco | Any-injury-reported | 16 | 18.260 | 8.02 (Blincoe-adjusted); ADS 0.88 | 3.98 observed; 5.82 Blincoe-adjusted | same |
| San Francisco | Airbag deployment | 7 | 18.260 | 2.31; ADS 0.38 | 1.79 | same |
| San Francisco | Serious injury+ | 2 | 18.260 | 0.46; ADS 0.11 | 0.31 | same |
| Los Angeles | Any-injury-reported | 8 | 6.448 | 2.37; ADS 1.24 (not significant) | 1.54 observed; 2.26 Blincoe-adjusted | Kusano T3 p11, A4 p31; Scanlon T2 |
| Los Angeles | Airbag deployment | 2 | 6.448 | 1.18; ADS 0.31 (not significant) | 1.17 | same |
| Los Angeles | Serious injury+ | 0 | 6.448 | 0.14; ADS 0.00 (not significant) | 0.15 | same |

Other Kusano figures: Austin 0 / 1 / 0 counts over 0.834M miles; all locations 48 / 18 / 2 over 56.700M miles; all-location blended benchmark 4.04 / 1.69 / 0.24 (Table 4). Calendar-year RO miles by city are in Table 2 (p10): Phoenix 0.0205 (2019), 0.0739, 0.328, 0.454, 6.52, 20.9 (2024), 2.83 (Jan 2025); SF 0.0700 (2022), 2.46, 13.5, 2.23; LA 0.140 (2023), 5.03, 1.28.

Mixed definitions: Kusano "airbag deployment" is any-vehicle airbag in the crash; "Suspected Serious Injury+" is the paper's term for serious-injury-or-worse. Benchmark "crashed vehicle rate" is per vehicle, not per crash.

waymo.com/safety/impact headline text (fetched 2026-12-08, via page summariser; no CSV downloaded):

| City | RO miles (through June 2026) | Crash counts any-injury / airbag / serious+ | Benchmark rate |
|---|---|---|---|
| Phoenix | 92.121M | MISSING (headline text) | MISSING |
| San Francisco Bay Area | 82.421M | MISSING (headline text) | MISSING |
| Los Angeles | 67.098M | MISSING (headline text) | MISSING |

Fleet-wide headline: 271.3M RO miles; reductions vs human benchmark of 82% any-injury-reported (841 fewer), 82% airbag deployment (357 fewer), 95% serious injury or worse (55 fewer). Per-city breakdown is in the downloadable data only (not fetched, per instruction).

Note: the page labels the region "San Francisco Bay Area", wider than the SF benchmark geography in Kusano; do not mix.

## Sources

- Kusano et al., "Comparison of Waymo Rider-Only Crash Rates by Crash Type to Human Benchmarks at 56.7 Million Miles", arXiv 2505.01515, https://arxiv.org/abs/2505.01515 (accepted manuscript PDF read: Table 2 p10, Table 3 p11, Table 4 p12, Table A4 p31). Published in Traffic Injury Prevention 2025: https://pubmed.ncbi.nlm.nih.gov/40378124/
- Scanlon et al., "Benchmarks for Retrospective Automated Driving System Crash Rate Analysis Using Police-Reported Crash Data", arXiv 2312.13228v2, https://arxiv.org/html/2312.13228v2 (Table 2, surface streets, passenger vehicles); Traffic Injury Prevention 2024, https://tandfonline.com/doi/full/10.1080/15389588.2024.2380786
- Waymo Safety Impact hub, https://waymo.com/safety/impact/ (headline text only)

## Confidence

- Kusano miles, counts, benchmark rates: high (read directly from the manuscript tables).
- Scanlon static rates: medium. Extracted by a page-reading tool from arXiv v2 HTML Table 2; only the first 100k of 131k chars were read, and the tool's SF surface-street mileage (862M) looks suspect, so verify against the PDF before quoting. Rates themselves are consistent in magnitude with Kusano's.
- Waymo.com per-city miles: medium-low. Obtained through a summariser, and the through-June-2026 date is as reported by it; confirm in a browser before citing. No date range is stated for the crash reductions.
- "2025 update": no standalone paper found; treated as the dynamic benchmark in Kusano 2025 (CSV4 supplement not downloaded). Not verified that none exists.

## Decisions this affects

- Use Kusano T3/T4/A4 as the per-city evidence base. Cite the dynamic-adjusted benchmark, not Scanlon static, when pairing with Kusano counts.
- LA is not statistically significant and has 8 / 2 / 0 events; do not claim an LA-specific safety margin. Serious+ is 0 in Phoenix and LA, 2 in SF: per-city serious claims are weak, aggregate only (2 events, 85% reduction).
- Any-injury benchmark is Blincoe-adjusted (underreporting corrected); airbag and serious are unadjusted. State this in the safety case.
- Per-city crash counts for later periods (beyond Jan 2025) need the Waymo CSV or NHTSA SGO data; headline text cannot supply them. Mark as a gap or open a follow-up to fetch the CSV.
- Geography labels: Maricopa County (benchmark) vs Phoenix (Waymo ops); SF city vs Bay Area (waymo.com).
