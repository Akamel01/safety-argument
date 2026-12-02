# 04 - Confidence quantification for the safety argument

Scope: decide whether/how to quantify confidence in a YAML GSN-style AV safety argument. Sources read in full text unless marked "abstract only". Section numbers refer to the cited document.

## 1. Eliminative Argumentation (SEI)

Source: Goodenough, Weinstock, Klein, *Eliminative Argumentation: A Basis for Arguing Confidence in System Properties*, CMU/SEI-2015-TR-005. https://www.sei.cmu.edu/documents/1248/2015_005_001_434813.pdf (earlier: ICSE 2013 paper "Eliminative induction: a basis for arguing system confidence").

- Premise (Sec. 2.3): "confidence increases as reasons for doubt are eliminated". A *confidence map* is a claim/evidence/inference-rule tree where every claim, evidence item and inference rule carries explicit doubts (defeaters).
- Defeater types (Sec. 2.2/2.3, table of defeater kinds):
  - Rebutting: doubt that contradicts a **claim**; "if R is true, the claim is false". Written "Unless ...".
  - Undermining: doubt about **evidence** validity (collection/interpretation errors). Written "But ...".
  - Undercutting: doubt about an **inference rule**; it does not make the conclusion false, it marks conditions under which the rule "does not necessarily apply". Written "Unless ...".
- Terminators: "Assumed OK" (elimination obvious, no further argument), "Is OK (deductive)" on tautological inference rules. Always include an undercutter for "unidentified reasons for failure" (Fig. 10, UC3.3).
- Baconian confidence (Sec. 2.3.1): defeaters at the leaves are eliminated or not. Confidence = **m|n** (m of n doubts eliminated); residual doubts = n - m. Defeater sets of sibling subtrees are unioned (Fig. 9: R2.1 = 2|4; top claim C1.1 = 2|7). Authors: "best to focus not on the number of eliminated doubts or the fraction ... but instead on the residual doubt", because it equals the remaining assurance work.
- Not weighted: doubts are not required to be equal (Sec. 1/3.2), but they argue relative importance is "not essential" (Sec. 3.2): insignificant doubts should not be entered at all, and unidentified/unincluded hazards fall under the unidentified-defeater category (footnote 19).
- Probabilistic variant (Sec. 2.3.2, 2.5): assign P(defeater eliminated), multiply for independent sibling defeaters (e.g. 1.00 x 0.90 = 0.90). Worked example: 4,100 failure-free tests give a 99%-confidence upper bound on pfd of 1.123e-3, so P(next 503 tests pass) = 0.57 (Sec. 2.5). Same section shows a weak leaf (0.10) collapsing the product (0.76 x 0.10 = 0.08).
- Why eliminative rather than enumerative induction (Sec. 3.4): counting passed tests says "something statistical"; eliminating a rebutter says "why the system works", and searching for defeaters counters confirmation bias.

## 2. Assurance 2.0 (Bloomfield and Rushby, SRI / Adelard)

- Manifesto, https://arxiv.org/abs/2004.10474 : defeaters are the formal expression of doubts; the **Indefeasibility Criterion**.
- *Assessing Confidence with Assurance 2.0*, SRI-CSL-2022-02R2, https://arxiv.org/pdf/2205.04522 (Introduction): the case must give "indefeasible justification" for the deploy decision, i.e. "all reasonable doubts and objections must have been so thoroughly considered and countered" that "no credible doubts remain that could change the decision". Indefeasibility is the "stopping criterion" for building and evaluating a case.
- Confidence is assessed from several perspectives, not one number (Sec. 2): logical soundness (does the case entail its claim), probabilistic valuation, dialectical examination (defeaters), residual doubts/risks.
- Residual doubts (Sec. 2, 6): unresolved defeaters are acknowledged, their likelihood x consequence assessed as risk, and the acceptance must be "a conscious one ... recorded in the assurance case".
- Probabilistic valuation (Sec. 2, 3): applied "only to cases that have already been judged valid and sound ... as augmentations ... not replacements"; conservative aggregation; main value is "apportioning effort across a case" and graduated assurance (cf. DAL/ASIL). They cite Graydon and Holloway as showing standalone probabilistic treatments are problematic.
- Statistical claims are better stated *inside* claims with an accepted theory (Sec. 2, "include probabilistic statements in the claims", e.g. reliability from random testing), not by external scoring of the argument.
- Defeater mechanics, SRI-CSL tech report *Defeaters and Eliminative Argumentation in Assurance 2.0*, https://arxiv.org/pdf/2405.15800 (Sec. 1-3): defeater with no subcase = open doubt, makes the affected claim *unsupported*; sustained (true) defeater makes the case unsound and forces a change or an explicit residual-risk acceptance; refuted (false) defeater exonerates the claim; "exact" defeaters (claim = negation of the target) vs "exploratory". Propagation is three-valued (true / false / unsupported), not numeric.

## 3. Bayesian Belief Networks

- Denney, Pai, Habli, "Towards measurement of confidence in safety cases", ESEM 2011, https://ntrs.nasa.gov/api/citations/20110016239/downloads/20110016239.pdf (Sec. III-IV): BN mirrors GSN; leaf nodes = uncertainty sources (e.g. proof correctness, calibration), five states very low..very high mapped to [0,1]; truncated-normal priors; non-leaf CPDs = weighted average of parents, variance = inverse of weight sum. Their own Discussion (Sec. IV) lists open problems: justifying leaf probabilities, CPDs, weights, BN structure/conditional independence, and dependence between argument legs.
- Hobbs and Lloyd (as summarized in Graydon and Holloway Sec. 4.1.1): leaves = elementary evidence, structure = argument, noisy-or / noisy-and instead of plain or/and. I did not read Hobbs and Lloyd directly.
- What it computes: a posterior probability for the top node given priors on leaves and CPTs. Every number is an elicited subjective input.

## 4. Dempster-Shafer, opinion triangle, evidential reasoning

All via Graydon and Holloway Sec. 4.1.2 (original papers not read):
- Cyra and Gorski: opinions (belief, disbelief, uncertainty, Josang triangle) on assumptions/facts/warrants, D-S formulae per step type, gives belief/disbelief/uncertainty per claim.
- Duan et al.: beta distribution + Josang opinion triangle over evidence, propagated to claims.
- Guiochet, Hoang, Kaaniche: D-S; belief = strength that claim true, uncertainty = lack of belief either way; disbelief excluded.
- Nair, Walkinshaw, Kelly, de la Vara: Evidential Reasoning on evidence-quality questions, tool-instantiated GSN pattern.
- Zeng et al.: five-point scale + improved Dempster rule.
- Wang: not retrieved; I could not verify this citation. Treat as unverified.
They compute (belief, disbelief, uncertainty) triples or ER grades, aggregated by hand-chosen combination rules.

## 5. Critique: Graydon and Holloway

NASA/TM-2016-219195 (May 2016; sometimes cited as 2017), https://ntrs.nasa.gov/api/citations/20160006526/downloads/20160006526.pdf
- Surveyed 12 techniques: 5 BBN, 6 D-S/opinion/ER, 1 weighted average (Sec. 4.1). Abstract: proponents "do not usually assess the efficacy ... through controlled experiment or historical study"; they show an illustrative example with a plausible result.
- Found counterexamples for 9 of 12 (Sec. 4.4). Three forms:
  1. Masking missing evidence or counterevidence (Sec. 4.4.1): strong evidence for other claims averages away undermined evidence or contrary evidence. In a D-S example the "Counterevidence" variant (sufficiency 0.05 vs 0.90 insufficiency on one item) still yields claim sufficiency 0.777 and is judged acceptable (Table 2).
  2. Sensitivity to arbitrary hazard scope (Sec. 4.4.2): splitting/merging hazards changes the score though management and evidence are unchanged.
  3. Technique-specific counterexamples (Sec. 4.4.3).
- Overprecision (Sec. 5.2): quantities risk "greater impression of trustworthiness" than a qualitative analysis of equally unknown quality. Not a defence that "there is no alternative".
- They do not claim the probability theories are wrong; "the proposed uses of those theories" are imperfect (Sec. 8).
- Validation tests they ask for (Sec. 6): repeatability across assessors, insensitivity to acceptable variance in argument structure, predictive power vs. incidents.
- Bloomfield and Rushby say their restricted approach avoids many of these (2205.04522, Sec. 2).

## 6. Assurance Claim Points (Hawkins, Kelly, Knight, Graydon)

"A New Approach to Creating Clear Safety Arguments", SSS 2011, https://www-users.york.ac.uk/~rdh2/papers/HawkinsSSS11.pdf (Sec. 3):
- Separate the *safety argument* from a *confidence argument*. An ACP is a marker (black rectangle in GSN) on an argument assertion: asserted inference (link claim to strategy/sub-claims), asserted context, asserted solution (evidence). Each ACP gets its own confidence argument justifying why the assertion should be believed.
- Qualitative: no numbers. Closest cousin of SEI undercutting/undermining defeaters (ACP on inference ~ undercutter, on solution ~ undermining).

## Recommendation for MVP

Implement three separate, never-blended things:

1. **Defeater ledger per node** (SEI + Assurance 2.0, Sec. 1-2 above). Each claim/inference/evidence node has a list of defeaters: `kind` (rebutting|undermining|undercutting), `text`, `status` (open | eliminated | sustained | accepted_residual), `eliminated_by` (evidence/subclaim ref), and for accepted residual a recorded `rationale`, `likelihood`, `consequence`. Always auto-add one "unidentified defeaters" undercutter per inference (SEI Fig. 10).
2. **Baconian report, not score** (SEI Sec. 2.3.1). Per node: union of leaf defeaters -> `m|n` and the residual list. Headline = residual-doubt count and the list, as the authors advise. Three-valued propagation as in Assurance 2.0 (open doubt => claim *unsupported*; sustained => case *unsound*, fail the check). Under 100 lines of Python.
3. **Statistical posterior only for quantitative leaf claims**, stated inside the claim (Assurance 2.0, 2205.04522 Sec. 2; SEI Sec. 2.5): e.g. miles driven with k events -> Clopper-Pearson / Beta posterior upper bound on rate vs. threshold. Output "bound X at confidence Y with N miles", reusing the SEI zero-failure reliability calculation. That result is the *evidence* attached to a claim; it feeds the ledger only by eliminating or failing a specific defeater ("rate exceeds threshold").

Optional cheap addition: ACP-style tag on inference/context/solution so the confidence argument has a named anchor.

What NOT to do:
- No single numeric confidence for the top claim, and no BBN/D-S/weighted averages over the argument tree: unvalidated, masks counterevidence, scope-sensitive, overprecise (Graydon and Holloway 4.4, 5.2). Elicited CPTs/weights are unjustifiable (Denney et al. Sec. IV).
- Do not multiply "probability a defeater is eliminated" across the tree for the headline (SEI itself shows 0.76 x 0.10 = 0.08 is driven by one guess; independence assumed).
- Do not weight or drop defeaters to make the ratio look better; do not present m|n as a percentage. Counts depend on how finely doubts are split (the hazard-scope problem applies to defeater granularity too), so show the list, not just the number.
- Do not treat "no known defeaters" as confidence; Assurance 2.0 stops only at indefeasibility judged by humans with residual risks consciously recorded.

Interview line: "Count and show open doubts, never average them; use statistics only where there is data, and keep that number as evidence, not as argument confidence."

## Gaps
- Wang's evidential-reasoning work and Hobbs and Lloyd original not read; only Graydon and Holloway summaries used.
- Goodenough 2012/2013 original papers not read; SEI TR-005 used.
- Section numbers in Bloomfield-Rushby reports are approximate (taken from table-of-contents and text headings).
