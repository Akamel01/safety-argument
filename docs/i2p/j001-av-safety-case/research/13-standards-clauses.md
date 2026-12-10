# Research 13: standards clause map and trace map

Date 2026-12-08. Read-only research; nothing committed. Purpose: cite clause number + official title only, never clause text.

Verification levels used on every row:
- **P** = primary document text read (the standard itself, a free official sample, or an official draft).
- **TOC** = official or publisher table of contents / preview page (title and number are as printed, body not seen).
- **[SECONDARY]** = only a secondary source (blog, consultancy, search summary, vendor listing).
- **[UNVERIFIED]** = no source seen this session.

Hard limits met this session (recorded, not worked around):
- UL Digital View (`https://www.shopulstandards.com/ProductDetail.aspx?productid=UL4600`) is free but needs an account and acceptance of terms. Not created. Koopman's page says "account required". Edition 3 text therefore **not read**.
- ISO Online Browsing Platform (`https://www.iso.org/obp/ui/#iso:std:iso:21448:ed-1:v1:en`) loads a gate: tick "I have read and agree to the Terms of Use", then "anonymous user". I did not tick the terms box (accepting terms needs the operator's yes). WebFetch to iso.org returns 403. The OBP route is untested beyond the gate. Titles below come from publisher sample/ToC PDFs instead.
- ANSI webstore preview PDFs returned an HTML bot page, not a PDF.

## 1. ANSI/UL 4600 (Edition 3, 2023)

### 1.1 Edition facts
| Fact | Source | Level |
|---|---|---|
| Title "Standard for Evaluation of Autonomous Products"; Edition 3 ANSI-approved 17 March 2023; Edition 2-1 also listed active; Editions 1 and 2 archived; paid price USD 716 to 1,567 | https://www.shopulstandards.com/ProductDetail.aspx?productid=UL4600 | TOC (catalogue page) |
| Ed 3 summary of topics: revises safety case framework to support autonomous trucking, trucking examples, "more precise definition of one SPI form", adds post-incident requirements in **10.6.6 and 10.6.7** | same page | TOC (the only Ed 3 clause numbers seen on a primary catalogue page) |
| Ed 3 adds trucking; "first responder" renamed "emergency responder"; STP merged with UL 4600-2 trucking panel | https://www.ul.com/news/ul-4600-edition-3-updates-incorporate-autonomous-trucking | [SECONDARY] (search snippet; page not opened) |
| Ed 3 covers heavy trucks; self-certification allowed; internal assessor OK; "digital view" is free to browse | Koopman slides https://users.ece.cmu.edu/~koopman/lectures/2023-06-19-UL4600_update_Koopman.pdf slides 2, 14 | P (Koopman is a voting member, not UL) |
| ODD prompts cited as **section 8.2.2** in Ed 3 era slide | same, slide 8 | P (Koopman slide) |
| Ed 2 (2022): same overall structure as Ed 1; assessment terminology and independent-assessor role changed; safety case terminology/structure cleaned up; terminology rewritten; no clause numbers given | https://safeautonomy.blogspot.com/2022/03/ul4600-version2.html | P (blog, no clause numbers) |
| Koopman FAQ: independent assessor required but may be internal; assessment report states degree of conformance; no UL conformance fee | https://safeautonomy.blogspot.com/p/ul-4600-faq.html | P (blog) |
| Guidebook chapter list (18 chapters) mirrors clauses 5 to 17 | https://safeautonomy.blogspot.com/2022/11/blog-post.html | P (blog) |
| Free Digital View: view-only, free, **registration required** | Koopman index https://users.ece.cmu.edu/~koopman/ul4600/index.html ("account required"); ULSE overview https://ulse.org/wp-content/uploads/2025/05/UL_Standards__Engagement_Digital_View_Functionality_Overview.pdf | [SECONDARY] for UL 4600 specifically; the registration rule is general to ULSE Digital View. Not tested. |

### 1.2 Clause structure
Clause numbers and titles below are read in full from the **Edition 1 voting draft of 13 Dec 2019** (https://users.ece.cmu.edu/~koopman/ul4600/191213_UL4600_VotingVersion.pdf, table of contents and body). Level **P for the draft**. **Edition 3 numbering is not checked.** Evidence the numbering is stable: Ed 2 "same structure"; Ed 3 post-incident 10.6.6/10.6.7 sits under draft 10.6 "Incident response"; Ed 3 era ODD prompts at 8.2.2 exists in the draft as an ODD clause. Treat the numbers as "draft numbering; Ed 3 probably the same at levels 1 and 2; sub-clause numbers may drift". Mark every site citation "Ed 3 numbering to be confirmed in Digital View" until the operator checks.

| Clause | Title (draft) | Use in our case |
|---|---|---|
| 4.1 | How to interpret normative elements (Normative) | prompt types |
| 5.1 General | | top claim form: claims, argument, evidence, scope ODD and lifecycle |
| 5.2 | Safety case style and format | |
| 5.3 | Claim and argument sufficiency (5.3.1 claims cover all hazards; 5.3.2 argument supports all claims; 5.3.3 avoid argument defects; 5.3.4 avoid defective construction patterns) | defeater ledger, argument coverage |
| 5.4 | Evidence sufficiency (5.4.1 all arguments supported by evidence; 5.4.2 arguments encompass validity of evidence; 5.4.3 hard-to-reproduce aspects) | evidence, run ids, reproducibility |
| 5.5 | Accepted risks (5.5.1 identified; 5.5.2 tracked through lifecycle) | residual defeaters |
| 5.6 | Safety culture | not addressed |
| 5.7 | Item scope (5.7.1 safety-related aspects; 5.7.2 concept of operations; 5.7.3 EooC boundary) | ODD/context |
| 6.1 General; 6.2 Fault model; 6.3 Hazards (6.3.1 identify hazards); 6.4 Risk evaluation (6.4.1 criticality level and initial risk; 6.4.2 life critical and significant injury risks; 6.4.3 acceptable risk specified at item level); 6.5 Risk mitigation and evaluation of mitigation effectiveness (6.5.1 to 6.5.4) | acceptance criterion |
| 7.1 to 7.7 | Human interaction; Human communication; Interactions with humans and animals; Human contribution to operational safety; **7.5 Vulnerable road user interaction**; Other vehicle interaction; Mode changes that invoke human safety responsibility | VRU risk-transfer defeater |
| 8.1 General autonomy pipeline; **8.2 Operational Design Domain (ODD)** (8.2.1 defined acceptably completely; 8.2.2 environmental aspects; 8.2.3 ODD violations; 8.2.4 changes to ODD tracked); 8.3 Sensing; 8.4 Perception; **8.5 Machine learning and "AI" techniques** (8.5.1 to 8.5.6); 8.6 Planning; 8.7 Prediction; 8.8 Item trajectory and system control; 8.9 Actuation; 8.10 Timing | ODD context; architectural/behavioral branches |
| 9.1 Development process rigor; 9.2 Software quality; 9.3 Defect data; 9.4 Development process quality | architectural branch (undeveloped) |
| 10.1 General; 10.2 Degraded operations; 10.3 Redundancy; 10.4 Fault detection and mitigation; 10.5 Item robustness; **10.6 Incident response**; 10.7 System timing; 10.8 Cybersecurity | architectural; 10.6 for post-incident monitoring |
| 11.1 General; 11.2 Data communications and networks; 11.3 Data storage; 11.4 Infrastructure support | |
| 12.1 V&V approaches...(12.1.1 acceptable evidence of acceptable item risk); 12.2 V&V methods; 12.3 V&V coverage (12.3.4 coverage of the ODD); 12.4 Testing; **12.5 Run-time monitoring** (12.5.1 detect safety related operational faults; 12.5.2 analysis of results); **12.6 Safety case updates** (12.6.1 triggered by changes; 12.6.3 updated after impact analysis) | monitoring branch; update loop |
| 13.1 General; 13.2 Tool identification; 13.3 Tool risk mitigation; 13.4 COTS and legacy risk mitigation | tool qualification: our statistical toolchain is not argued (note as gap) |
| 14.1 General; 14.2 Requirements/design validation; 14.3 Handoff from design to manufacturing; 14.4 Manufacturing and item deployment; 14.5 Supply chain; 14.6 Field modifications and updates; **14.7 Operation**; 14.8 Retirement and disposal | lifecycle |
| 15.1 Maintenance and inspection; 15.2 Required maintenance and inspections; 15.3 Non-operational safety | not addressed |
| **16.1 General** (16.1.1 SPIs incorporated into the safety case); **16.2 Metric definition** (16.2.1 item acceptable according to defined set of safety metrics; 16.2.2 SPIs to detect potentially ineffective risk mitigation; 16.2.3 SPIs on interactions between item, subsystems and environment; 16.2.4 SPIs on fault and failure recovery; 16.2.5 SPIs on safety culture); **16.3 Metric analysis and response** (16.3.1 data collected; 16.3.2 item improvement responsive to SPI data; 16.3.3 non-SPI data analysed) | SPIs |
| **17.1 Conformance assessment**; 17.2 Conformance assessment package; 17.3 Independent assessment; 17.4 Conformance monitoring; 17.5 Prompt element feedback | conformance statement |

Sub-clause titles in 16.2.x and 16.3.x are the draft's one-line "shall" statements, not short titles. For the site, quote the number and the level-2 title only ("16.2 Metric definition"), not the shall sentence.

Clause 16 detail read from the draft is already in research 02 (prompt types, 16.2.1 MANDATORY lists, 16.2.2 note "relying solely upon item level lagging metrics is not acceptable"). Those rest on the draft; Ed 3 wording not seen. Koopman's SPI definition (https://safeautonomy.blogspot.com/2021/06/a-more-precise-definition-of-ansiul.html) and Ed 3's "more precise definition of one SPI form" probably match; [UNVERIFIED] that they are the same change.

### 1.3 Prompt-element types and conformance (draft clause 4.1.1, Table 4.1) - P for the draft
- MANDATORY: always addressed; no deviation; any deviation is non-conformance.
- REQUIRED: deviation only if documented argument that the element is intrinsically incompatible with the item or its current deployment state; otherwise non-conformance.
- HIGHLY RECOMMENDED: deviation allowed with a recorded technical rationale; impact analysis and lifecycle tracking watch the rationale.
- RECOMMENDED: optional; need not be mentioned.
- PITFALL: conditional epistemic defeater ("if X then risk Y"); the case is invalid unless the pitfall is argued away (X false, or Y mitigated). Pitfall category follows its parent list's category. Each pitfall applies to the scope of its own clause.
- CONFORMANCE statements: guidance per clause on where to look; assessors may go beyond; assessment is by someone other than the developer (self-audit plus independent assessment, clause 17).
- Prompt lists are minimum sets, not exhaustive; "at least one of" lists need one alternative; list elements cannot be tailored away without justification.
Consequence for the site: "addresses" in our trace map is a claim about our argument, not a conformance claim. We must never write "conforms to UL 4600".

## 2. ISO 21448:2022 (SOTIF), Road vehicles - Safety of the intended functionality
Source: DIN-published table of contents of ISO 21448:2022-06 (https://www.din.de/de/mitwirken/normenausschuesse/naautomobil/veroeffentlichungen/wdc-beuth:din21:356927331/toc-3372039/download). Level **TOC**. Catalogue: https://www.iso.org/standard/77490.html (403 to fetch; known from earlier search snippets).

| Clause | Title |
|---|---|
| 3 | Terms and definitions (3.1 acceptance criterion; 3.33 validation target; 3.30 triggering condition, as quoted in Nagel et al. arXiv 2304.10170, [SECONDARY]) |
| 4 | Overview and organization of SOTIF activities (4.2.2 The four scenario areas) |
| 5 | Specification and design |
| 6 | Identification and evaluation of hazards (6.3 Hazard identification; 6.4 Risk evaluation; **6.5 Specification of acceptance criteria for the residual risk**) |
| 7 | Identification and evaluation of potential functional insufficiencies and potential triggering conditions |
| 8 | Functional modifications addressing SOTIF-related risks |
| 9 | Definition of the verification and validation strategy |
| 10 | Evaluation of known scenarios (**10.7 Evaluation of the residual risk due to known hazardous scenarios**) |
| 11 | Evaluation of unknown scenarios (**11.3 Evaluation of residual risk due to unknown hazardous scenarios**) |
| 12 | Evaluation of the achievement of the SOTIF (12.3 Methods and criteria for evaluating the SOTIF; 12.4 Recommendation for SOTIF release) |
| 13 | Operation phase activities (13.3 Topics for observation; 13.4 SOTIF issue evaluation and resolution process) |
| Annex A | (informative) General guidance on SOTIF |
| Annex B | (informative) Guidance on scenario and system analyses |
| Annex C | (informative) Guidance on SOTIF verification and validation |
| Annex D | (informative) Guidance on specific aspects of SOTIF |

Corrections to research 02: "Clause 10 known, Clause 11 unknown" confirmed. "Validation target" is a definition in clause 3, and the acceptance criteria are specified in **6.5**, V&V strategy in **9**. Annex C.2 (tau formula, from Nagel) sits in Annex C; sub-annex titles C.x/D.x not visible in this ToC (only level-1 annex titles listed). [SECONDARY] for C.2.

## 3. ISO/TS 5083:2025, Road vehicles - Safety for automated driving systems - Design, verification and validation
Source: iTeh free document preview PDF (https://cdn.standards.iteh.ai/samples/81920/972e362f5d59439389bf949f5b8a96ce/ISO-TS-5083-2025.pdf; catalogue https://standards.iteh.ai/catalog/standards/iso/b0e17c08-7ba2-4f61-80d5-45fb0aa73f7e/iso-ts-5083-2025). Level **TOC** (contents and foreword read; body not available). First edition 2025-04; replaces ISO/TR 4804:2020 (foreword, P).

| Clause | Title |
|---|---|
| 5 | Document overview and motivation (5.4 Safety life cycle; **5.5 Description of ADS safety case**, 5.5.3 How this document supports a layered structure of an ADS safety case; 5.7 Application of other standards; 5.8 Safety principles of ADS) |
| 6 | Safety strategy (6.1 Defining the ADS feature; **6.2 Defining the risk acceptance criteria**, with example solutions 6.2.3 to 6.2.7 incl. "Quantitative risk balance"; 6.3 Defining safety requirements) |
| 7 | Safety by design (7.1 ADS design; 7.2 ADS external design, prerequisites and assumptions; 7.3 ADS verification; 7.4 Verification and confirmation of aspects external to the ADS) |
| 8 | Validation (8.4 Example solution: Metrics; 8.5 Example solution: Validation through computation of collision rates; 8.6 Example solution: Generating evidence for injury risk assumptions external to the ADS) |
| 9 | Operation of the ADS-equipped vehicle (9.2.2 Field monitoring including data collection; 9.2.3 Cybersecurity monitoring related to safety of ADSs; 9.2.4 Change management during the operational phase; 9.2.6 Management of crashes and incidents) |
| 10 | Verification and validation requirement considerations |
| Annexes | A Example application of the concepts; B Safety for artificial intelligence (AI) - Application to automated driving systems; C List of related standards; D Safety principles for ADS; E Safety strategy example solutions; F Safety by design and verification example solutions; G Validation example solutions; H Verification and validation example solutions (all informative) |

Notes: the title says "Design, verification and validation" (research 02 summarised it differently). "Positive risk balance" does not appear as a title; "Quantitative risk balance" is an example-solution heading under 6.2.6, so we may cite 6.2 for risk acceptance criteria and say the example solutions include a quantitative risk balance. Clause 8 sub-title numbers 8.2 and 8.3 are garbled in the preview (General; Requirements and recommendations, order inferred). Do not cite 8.2/8.3 numbers. Licence text in the sample PDF forbids reproduction and redistribution and has an "External Purpose" licence type for digital services; see section 9.

## 4. ISO 26262:2018 (Road vehicles - Functional safety)
Source: iTeh sample of Part 2 (https://cdn.standards.iteh.ai/samples/68384/a48c82d694274496bcb249700a63ac2f/ISO-26262-2-2018.pdf), contents read. Level **TOC**. Other parts not opened.

ISO 26262-2:2018, Management of functional safety:
- 5 Overall safety management (5.4.2 Safety culture; 5.4.6 Project-independent tailoring of the safety lifecycle)
- 6 Project dependent safety management: 6.4.3 Impact analysis at the item level; 6.4.5 Tailoring of the safety activities; **6.4.8 Safety case**; **6.4.9 Confirmation measures**; 6.4.10 Confirmation reviews; 6.4.11 Functional safety audit; 6.4.12 Functional safety assessment; 6.4.13 Release for production
- 7 Safety management regarding production, operation, service and decommissioning

Correction: "confirmation measures" is in **Part 2, clause 6.4.9**, not Part 8. Part 8 is "Supporting processes" [UNVERIFIED this session]. Relevance: ISO 26262 is about E/E malfunction; our case is on collision rates and does not address it; the architectural branch (undeveloped) is where it would attach.

## 5. ISO 34503:2023 and ISO 34502:2022
**ISO 34503:2023, Road vehicles - Test scenarios for automated driving systems - Specification for operational design domain.** Source: DIN ToC (https://www.din.de/de/mitwirken/normenausschuesse/naautomobil/veroeffentlichungen/wdc-beuth:din21:371879457/toc-3487472/download). Level **TOC**. (Research 02 called it a "taxonomy" standard; the official title is as above, the taxonomy is clause 8.)
- 5 Operational design domain (ODD) and target operational domain (TOD); 6 ODD and scenario relationship; 7 ODD requirements and application (7.1 Abstraction of ODD definition; 7.2 Monitoring ODD attributes; 7.3 Implication to scenario-based testing); **8 ODD taxonomy** (8.2 Top level ODD classification); **9 Scenery elements**; **10 Environmental conditions** (10.2 Weather; 10.4 Illumination); **11 Dynamic elements** (11.1 Traffic agents; 11.2 Subject vehicle); **12 ODD definition format** (12.4 Inclusion, exclusion, and conditional; 12.6 Objective boundaries); Annex A (informative) Operational design conditions (ODC); Annex B (informative) Examples of ODD definition.

**ISO 34502:2022, Road vehicles - Test scenarios for automated driving systems - Scenario based safety evaluation framework.** Source: iTeh sample (https://cdn.standards.iteh.ai/samples/78951/aaa4e667f3d942f7a502044361312a2f/ISO-34502-2022.pdf). Level **TOC**.
- 4 Test scenario-based safety evaluation process: 4.2 Safety test objectives; 4.3 Specification of the relevant scenario space; 4.4 Derivation of critical scenarios based on risk factors; 4.5 Derivation of test scenarios based on covering the relevant scenario space; 4.6 Derivation of concrete test scenarios and test scenario allocation; 4.7 Test execution; 4.8 Safety evaluation.
- Annex F Qualification of virtual test platforms; Annex G Scenario database and parameter variation methods; Annex J **Risk evaluation based on positive risk balance**; Annex K Constrained random testing to identify unknown critical scenarios; Annex L Sufficiency of traffic data to develop parameter ranges (all informative). Scope is limited-access highways per [SECONDARY] search summary; our case is urban robotaxi, so cite 34502 as method reference only, mostly "partially".

## 6. Definitions and other references
- **SAE J3016_202104** (free download from SAE: https://www.sae.org/standards/content/j3016_202104/; also https://saemobilus.sae.org/content/j3016_202104). SAE news release says free of charge [SECONDARY, search result; page not opened]. Terms we use: ODD, DDT, ADS, driving automation levels (Waymo is Level 4). I did not read clause numbers; cite by term (J3016 section 3, definitions) only after the operator opens the PDF. [UNVERIFIED] for section numbers. Waymo's own paper cites SAE J3016 section 3.11 for driverless operation (arXiv 2011.00054 line 311, P).
- **IEEE 2846-2022**, Assumptions for Models in Safety-Related Automated Vehicle Behavior (https://standards.ieee.org/ieee/2846/10831/). Scope seen only; clause titles not public in what I fetched. Companion IEEE 3321-2024 and amendment 2846a-2025 [SECONDARY]. Relevant to the behavioral branch (undeveloped). No clause cited.
- **ISO/PAS 8800:2024**, Road vehicles - Safety and artificial intelligence (https://www.iso.org/standard/83303.html). Safety of AI/ML elements inside vehicle E/E systems; clause 6 title "AI within the context of road vehicles system safety engineering and basic concepts" (ANSI preview via search, [SECONDARY]). Relevance: would anchor an ML-safety sub-branch of the architectural branch. UL 4600 8.5 and ISO/TS 5083 Annex B cover the same ground. Not addressed by us.

## 7. Freely available argument-relevant guidance
- **GSN Community Standard Version 3, SCSC-141C, May 2021** (https://scsc.uk/SCSC-141C; PDF https://scsc.uk/r1386.pdf). **P**, full text read; licence CC BY 4.0 (attribute SCSC ACWG, give source, indicate changes). Numbering is `Part:section`, e.g. "1:2". Part 0 Introduction and concepts (0:1 to 0:4); **Part 1 Definition of the GSN** (1:2 Core GSN, 1:2.1 Notation, 1:2.2 Notation Interpretation, 1:2.3 Language of Goal Structures; 1:3 Argument Pattern Extension; 1:4 Modular Extension; **1:5 Confidence Argument Extension**, 1:5.2 ACP Notation; **1:6 Dialectic Extension**, 1:6.2 Notation, 1:6.4 The Language of Dialectics in Goal Structures); **Part 2 Guidance** (2:3 Developing goal structures top-down: the GSN six-step method; 2:6 Avoiding common errors: structural issues; 2:7 Evaluating goal structures; 2:10 Confidence argument guidance; 2:11 Dialectic extension guidance); Annex 2:A Deprecated Extensions to GSN. Our defeaters map to Part 1 section 1:6 (dialectic) and ACPs map to 1:5.
- **Def Stan 00-056 Issue 7**: Part 1 (Requirements) Issue 7 dated 2017 exists [SECONDARY, SAI Global listing https://infostore.saiglobal.com/en-us/Standards/DEFSTAN-00-56-PT1-7-2017-2017-369666_SAIG_DEFSTAN_DEFSTAN_842128/]. A Contracts Finder copy says Issue 8 (14 Oct 2023) supersedes Issue 7 [SECONDARY, snippet of https://www.contractsfinder.service.gov.uk/Notice/Attachment/08fd7334-455a-4f90-a268-78f516f9857e]. I did not read either. Only the Issue 4 wording is quoted by a MOD procedure (SMP12, https://www.asems.mod.uk/node/93): a structured argument, supported by evidence, that a system is safe for a given application in a given environment [SECONDARY, historical]. Recommendation: cite "Def Stan 00-056 (the MOD safety case definition lineage)" only as history, never as current Issue 7 clause. [UNVERIFIED] for Issue 7/8 wording.
- **UK Statement of Safety Principles (SoSP) consultation**, Department for Transport, CP 1598, June 2026, OGL v3.0: https://assets.publishing.service.gov.uk/media/6a79a68429aec7cd59ccc07a/automated-vehicles-statement-safety-principles.pdf. **P**, text read. It is a **draft** under the Automated Vehicles Act 2024, not law. Draft principles (numbers are the draft's): 1 traffic laws and Highway Code; 2 maintain control; 3 predict, detect and respond to hazards; 4 adapt to road and weather; 5 predictable behaviour; **6 improve road safety in Great Britain for all (no disproportionate risk increase to any group)**; **7 interact safely with all road users, particularly vulnerable road users**; 8 emergency services; **9 operate only within the limits of design (ODD)**; **10 account for the territory (comparisons to human drivers representative of comparable locations and circumstances)**. It also lists Law Commission standards: as safe as a competent and careful human driver; as safe as a human driver who does not cause a fault accident; overall safer than the average human driver. Principles 6, 7, 9 and 10 map directly onto our VRU risk-transfer defeater, ODD and like-for-like benchmark defeater. Do not call it final. No clause numbers; cite "draft principle N".
- **NHTSA**: no current ADS safety case framework document found. AV Framework (Apr 2025) is a policy programme; AV STEP proposal withdrawn [SECONDARY, search snippets: https://www.nhtsa.gov/press-releases/av-framework-plan-modernize-safety-standards]. The Standing General Order crash reporting is already our data source (spec AC-19). "A Vision for Safety 2.0" (2017) voluntary safety self-assessment is [UNVERIFIED this session]. Recommend: no NHTSA clause mapping; cite SGO only as data provenance.
- **Koopman companion texts**: UL 4600 Guidebook (https://safeautonomy.blogspot.com/2022/11/blog-post.html; paid book, chapter titles free); Koopman and Widen 2024, "Tyranny of net risk metrics" (https://users.ece.cmu.edu/~koopman/pubs/Koopman2024_TyrannyNetRiskMetrics.pdf, read in research 02); Koopman SPI post (see 1.2); "Key ideas" slides L109 (https://users.ece.cmu.edu/~koopman/lectures/ece642/L109_UL4600.pdf, not read).
- **Waymo**: "Waymo's Safety Methodologies and Safety Readiness Determinations" (arXiv 2011.00054, https://arxiv.org/pdf/2011.00054). **P**. It names UL 4600 (it says UL 4600 does not set an acceptable-risk level; text lines ~384 to 391), ISO 26262-1 (2018) and ISO/PAS 21448:2019, and says its analyses are "consistent with, but not dependent on" SOTIF. It cites standards by name and year only, no clause numbers. So no Waymo-derived clause trace exists; do not imply Waymo claims conformance to any standard.

## 8. Proposed trace map
Strength key: **A** addresses (an argument element in the shipped case or its text speaks to the clause topic), **P** partially, **N** not addressed (cite honestly as a gap). "Basis" says where the clause is checked (P/TOC). UL numbers are draft numbering (Ed 3 to confirm). All strengths are our own assessment of our argument, not a conformance claim.

| Our element | x-std key (UL 4600) | x-std key (others) | Strength | Note |
|---|---|---|---|---|
| Top claim: fleet acceptably safe in defined ODD, over lifecycle | `ul4600:5.1`, `ul4600:5.7` | `iso21448:6.5`, `iso5083:5.5`, `uksosp:6` | P | claim form and scope yes; lifecycle only via branches |
| ODD context (city, rider-only miles, driverless) | `ul4600:8.2` | `iso34503:8`, `iso34503:12`, `sae-j3016:odd`, `uksosp:9` | P | ODD stated at city level, not as an ISO 34503 attribute set |
| Acceptance criterion (rate ratio vs benchmark, spread) | `ul4600:6.4`, `ul4600:16.2` | `iso21448:6.5`, `iso21448:3.1`, `iso5083:6.2`, `iso34502:AnnexJ`, `uksosp:10` | P | criterion declared; no tolerable-rate decomposition from 21448 Annex C; ties to 5083 6.2 "risk acceptance criteria" |
| Branch 1 architectural (undeveloped) | `ul4600:8.3-8.9`, `ul4600:9`, `ul4600:10` | `iso26262-2:6.4.8`, `iso21448:5`, `iso21448:7`, `iso5083:7.1`, `iso-pas-8800:6` | N | undeveloped by design; list so gap shows in the coverage view |
| Branch 2 behavioral (undeveloped) | `ul4600:8.6`, `ul4600:7.5` | `ieee2846:all`, `iso34502:4`, `iso21448:10`, `uksosp:1` | N | undeveloped |
| Branch 3 in-service collision risk vs human benchmark | `ul4600:6.4.3`, `ul4600:12.1`, `ul4600:14.7` | `iso21448:10.7`, `iso21448:12`, `iso5083:8`, `iso5083:8.5`, `uksosp:10` | A (14.7 N: operation process not argued) | 5083 8.5 is the "computing collision rates" example solution |
| Hierarchical-model evidence (per city, spread, posterior, runs) | `ul4600:5.4`, `ul4600:12.1` | `iso21448:11.3`, `iso21448:12.3` | P | 5.4.2 validity of evidence covered through run ids, defeaters; 11.3 unknown-scenario residual risk not modelled |
| Defeater ledger (m|n, statuses) | `ul4600:5.3`, `ul4600:5.5`, `ul4600:4.1` (pitfalls) | `gsn3:1:6`, `gsn3:1:5`, `gsn3:2:11` | A | strongest alignment: GSN dialectic and UL 4600 pitfalls as defeaters; 5.5 accepted risks = `residual` status |
| D-benchmark-like-for-like | `ul4600:6.4.3` (baseline pitfall) | `uksosp:10`, `iso34502:AnnexL`, Koopman and Widen 2024 | P | pitfall text paraphrase only |
| D-vru-risk-transfer | `ul4600:7.5` | `uksosp:6`, `uksosp:7` | P | evidence is aggregate, per-city human VRU share unavailable (spec AC-19) |
| D-negligent-driving | `ul4600:8.6`, `ul4600:6.4` | `uksosp:1`, `uksosp:6` (draft) | P | |
| Branch 4 continuous monitoring: lagging SPI (collision rate) | `ul4600:16.1`, `ul4600:16.2`, `ul4600:16.3` | `iso21448:13`, `iso5083:9.2.2`, `iso5083:9.2.6` | A for 16.2.1 (incident/collision rate by ODD subset); P for 16.3 (no corrective-action loop run) | 16.2.2 explicitly says item-level lagging alone is not acceptable, so leading SPI gap matters |
| Branch 4 leading SPI (surrogate-conflict rate, undeveloped, "pending: road-digital-twin") | `ul4600:16.2.2`, `ul4600:12.5` | `iso21448:13.3` | N | honest gap; mitigation-effectiveness SPI mandatory in draft 16.2.2 |
| SPI threshold and target-before-deployment | `ul4600:16.2.1` | `iso5083:9.2.2` | P | threshold is the criterion; "set before deployment" is not our situation |
| SPI violation to corrective action to case update | `ul4600:16.3.2`, `ul4600:12.6`, `ul4600:5.5.2` | `iso21448:13.4`, `iso5083:9.2.4` | N | the owner panel's draft diff approximates 12.6; no field-defect process |
| Conformance claim / assessment | `ul4600:17.1`, `ul4600:17.3` | | N | illustrative case: no assessor, no conformance package. State this on the site |
| Safety culture, tools, supply chain, maintenance, cybersecurity | `ul4600:5.6`, `ul4600:13`, `ul4600:14.5`, `ul4600:15`, `ul4600:10.8` | `iso5083:9.2.3`, `iso5083:9.2.5` | N | list so the coverage view shows they are out of scope (decision.md non-goals) |
| Machine learning in ADS | `ul4600:8.5` | `iso-pas-8800`, `iso5083:AnnexB` | N | not argued |

Suggested data shape on a GSN element:
```yaml
x-std:
  - {id: "ul4600:16.2",   edition: "draft-2019-12 numbering", strength: partial, basis: P}
  - {id: "iso5083:6.2",   edition: "TS 5083:2025",           strength: partial, basis: TOC}
```
with a separate catalogue file keyed by id: `{doc, clause, title, source_url, checked: P|TOC|SECONDARY, edition_note}`. A build check: every `x-std` id resolves in the catalogue; a clause with `checked: SECONDARY` renders with a visible marker.

## 9. Licensing and honesty rules (for the site)
Not legal advice. Rules proposed from what the documents themselves state.
1. Show clause **number + official title** and a link to the publisher's page. Do not reproduce clause text, "shall" sentences, prompt-element text, tables, figures or annex content from UL 4600, ISO or IEEE documents. Paraphrase only, short and factual.
2. ISO's own preview PDFs carry "COPYRIGHT PROTECTED DOCUMENT" and the 5083 sample's licence text restricts reproduction and external digital use of the publication or "fragments". A clause number and title is a bibliographic reference, but do not republish a whole table of contents. Cite only the clauses an element traces to. Keep this research file internal (repo is private? check) and do not mirror the DIN/iTeh ToC lists on the site.
3. Free to quote and adapt with attribution: GSN Community Standard v3 (CC BY 4.0: attribute SCSC ACWG, link https://scsc.uk/SCSC-141C, mark changes); UK SoSP consultation (OGL v3.0, and note it is a June 2026 draft). SAE J3016_202104 is free to download but still copyrighted; terms by name only.
4. Say "addresses / partially / not addressed" about **our argument**; never "conforms", "complies", "certified" or "assessed". Add: "illustrative; no independent assessment; not a UL 4600 conformance claim" next to the coverage view.
5. Per row, show the verification mark: **P** primary text read, **TOC** table of contents only, **[SECONDARY]**. Show the edition: "UL 4600 numbering from the Dec 2019 voting draft of Edition 1; Edition 3 (2023) numbers not confirmed" until the operator confirms in Digital View.
6. Do not imply Waymo, UL, ISO or any assessor endorses or maps to this case. Waymo's paper gives no clause trace.
7. No Def Stan 00-056 Issue 7 clause citations (unverified, superseded by Issue 8 per a secondary source).
8. Recheck before each release: ISO status flags differ across pages (5083 shown as stage 90.92, "to be revised", in research 02); 21448 and 26262 are under revision [UNVERIFIED].

## 10. What the operator should view or buy to verify
- UL 4600 Edition 3 clause numbers and titles: free Digital View after account sign-up, https://www.shopulstandards.com/ProductDetail.aspx?productid=UL4600 (view-only; paid copy USD 716 and up). Check: level-2 titles above, 8.2.2, 10.6.6/10.6.7, 16.2.1, 16.2.2, 16.3.2, 17.1, and whether PITFALL/prompt types are unchanged.
- ISO 21448 and 5083 body text is not needed for titles. To confirm titles on the official platform: ISO OBP anonymous browse (needs the operator to accept the Terms of Use), https://www.iso.org/obp/ui/#iso:std:iso:21448:ed-1:v1:en and https://www.iso.org/obp/ui/#iso:std:iso:ts:5083:ed-1:v1:en [URL pattern not tested]. To verify **what** 5083 6.2, 8 and 9 require, purchase: https://www.iso.org/standard/81920.html. 21448 purchase: https://www.iso.org/standard/77490.html.
- SAE J3016_202104 (free): https://www.sae.org/standards/content/j3016_202104/ to confirm term section numbers.
- ISO 34503 purchase: https://www.iso.org/standard/78952.html; ISO 34502: https://www.iso.org/standard/78951.html.
- IEEE 2846-2022: https://standards.ieee.org/ieee/2846/10831/ (paid; only needed if the behavioral branch is developed).
- Def Stan 00-056 Issue 8, if the MOD lineage is cited: https://www.contractsfinder.service.gov.uk/Notice/Attachment/08fd7334-455a-4f90-a268-78f516f9857e (free, not read).
