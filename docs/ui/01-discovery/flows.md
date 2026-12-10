# Task flows

One flow per journey. Routes are in `../02-ia/routes.csv`; screen ids are the ids used there. Step ids (`J-n.k`) are the ids used in `journey_steps`. Alternate steps (A) are not on the optimal path. Priorities: P1 J-1, J-2; P2 J-3, J-4, J-8; P3 J-5, J-6, J-7. Release: J-1 to J-4 and J-8 are R1; J-5 to J-7 are R2.

## J-1 Follow the argument to a claim (P1, desktop, guest)
Goal: "Show me how you argue the fleet's collision risk is acceptably low, and where the argument is weak."
Optimal steps: 6.
1. J-1.1 Open the home page. Screen: home.
2. J-1.2 Choose Argument in the navigation. Screen: argument-gsn.
3. J-1.3 Open the developed branch (in-service) in the tree; undeveloped branches are visibly marked. Screen: argument-gsn. (As built, the tree opens every branch by default, so this step needs no click.)
4. J-1.4 Select one city and outcome claim. Screen: claim. (As built: select the claim in the tree, then Open claim page in the detail panel.)
5. J-1.5 Read its acceptance criterion, evidence with source links, and results per spread. Screen: claim.
6. J-1.6 Read the claim's defeaters and follow the link to the residual doubts for its branch. Screen: claim.
Alternates: J-1.A1 from a claim, open Methodology (model, priors, acceptance rule, spread set). Screen: methodology. J-1.A2 open Sources to check a primary URL. Screen: sources.
Success (observable): the claim page shows criterion, evidence, posterior median, interval and P(RR < 1) per spread, source links, and the residual-doubt list for its branch, with no dead end on the way.

## J-2 Headline on a phone (P1, phone, guest)
Goal: "What is this and is it credible?"
Optimal steps: 2.
1. J-2.1 Open the home page at 375 wide. Screen: home.
2. J-2.2 Read the first screen. Screen: home.
Success: with no scrolling, the first screen states what the case is, the top claim's status framed as deliberate, the results line counting the nine claims by status, and the text "illustrative case on public data, not any company's safety case".

## J-3 Confidence and what would change my mind (P2, desktop, guest)
Goal: "How confident are you, and what would change your mind?"
Optimal steps: 4.
1. J-3.1 Open the home page. Screen: home.
2. J-3.2 Choose Confidence in the navigation. Screen: confidence.
3. J-3.3 Read m|n per branch and the defeater ledger. Screen: confidence.
4. J-3.4 Find the miles needed for the serious-injury claim and the residual doubts. Screen: confidence.
Success: the confidence page shows the ledger with m|n for each branch, the residual-doubt lists, and the miles needed (or the reason it is not attainable) for each unsupported claim.

## J-4 Same argument in CAE (P2, guest)
Goal: "Show me the same argument in CAE."
Optimal steps: 2.
1. J-4.1 Open the Argument page. Screen: argument-gsn.
2. J-4.2 Switch to the CAE view. Screen: argument-cae.
Success: the CAE view shows the same claim ids as the GSN view, each strategy with its block type, and any selected claim stays selected and in view.

## J-5 Change a parameter, run, publish (P3, owner, desktop)
Goal: "Raise the acceptance threshold to 0.99, re-run, and publish if the claims still hold."
Optimal steps: 6. Precondition: signed in.
1. J-5.1 Open the control panel. Screen: owner-panel.
2. J-5.2 Set the threshold to 0.99; other fields keep their defaults. Screen: owner-panel.
3. J-5.3 Start the run. Screen: owner-panel.
4. J-5.4 Open the run when it finishes (the panel shows its state while it runs). Screen: owner-run.
5. J-5.5 Compare each claim's status with the published run; differences are highlighted. Screen: owner-run.
6. J-5.6 Publish the run. Screen: owner-run.
Success: a new run appears with its own run id and changed results and statuses; after publishing, a signed-out load of the site shows that run id (within the spec's 5-minute bound).

## J-6 What changed since the last release (P3, owner)
Goal: "What changed in the draft since the last release?"
Optimal steps: 2.
1. J-6.1 Open the control panel. Screen: owner-panel.
2. J-6.2 Open the draft. Screen: owner-draft.
Success: the draft lists claims added, removed and changed, defeaters opened and closed, and the change in each coverage measure.

## J-7 Guest tries an owner page (P3, guest)
Goal: "Can I change the model?"
Optimal steps: 1.
1. J-7.1 Open an owner page (for example `/owner`). Screen: owner-panel. The visitor is redirected to Papyrus sign-in; nothing changes.
Alternate: J-7.A1 after signing in at Papyrus, the browser returns to the sign-in callback, which sends the visitor to the owner page they asked for (a signed-in non-owner sees "owner only"). Screen: auth-callback.
Success: the browser lands on Papyrus sign-in (Supabase OAuth authorize, then the papyrus-home consent page, ADR 0017); no run is created and no publication changes.

## J-8 Trace the argument to standards (P2, guest, new from ADR 0022)
Goal: "How does your argument map onto UL 4600 and SOTIF?"
Optimal steps: 2.
1. J-8.1 Open the home page. Screen: home.
2. J-8.2 Choose Standards in the navigation (More on a phone). Screen: standards.
Success: one coverage matrix per standard, each row with clause number, official title, the elements that address it, address it in part or leave a gap, and a verification level; the page says it is an illustrative trace, not a conformance assessment.
