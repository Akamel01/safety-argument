// Copy for the non-ideal states, from docs/ui/02-ia/microcopy.csv (plus short stand-ins where the csv has none).
// Keyed "<screen>.<state>" first, then "<state>". A state with no entry renders the ideal page.
export type Spec = {
  kind: "status" | "error" | "empty" | "notice";
  text: string;
  action?: string;
  href?: string;
  mark?: string;
  keep?: boolean; // show the ideal page under it
};

export const DISCLAIMER = "This is an illustrative case on public data. It is not any company's safety case.";
const SIGNEDOUT = "You are being sent to Papyrus sign-in. Nothing has changed.";
const DENIED = "This account is not the owner. Only the owner can use the control panel. Sign out and sign in with the owner account.";
const NETWORK = (what: string) => ({ kind: "error", text: `The ${what} could not load. Check your connection and reload.`, action: "Reload" }) as const;
const OPEN_ARG = { action: "Open the argument", href: "/argument/" };

export const STATE_COPY: Record<string, Spec> = {
  loading: { kind: "status", text: "Loading the safety case." },
  "error-network": { kind: "error", text: "The page could not load. Check your connection and reload.", action: "Reload" },
  offline: { kind: "notice", text: "You are offline. Showing what was loaded last.", mark: "waiting", keep: true },
  "permission-denied-guest": { kind: "notice", text: SIGNEDOUT, mark: "loading" },
  "permission-denied-user": { kind: "error", text: DENIED, action: "Sign out" },

  "home.empty": { kind: "empty", text: "No published run is available yet. The case structure is shown without results. Open the Argument page.", ...OPEN_ARG },
  "home.partial": { kind: "notice", text: "One claim has no results in the published run. Its row reads Not available in this run.", keep: true },
  "argument-gsn.empty": { kind: "empty", text: "No claim is selected. Select a claim in the tree to see its details.", keep: true },
  "argument-gsn.partial": { kind: "notice", text: "No run is published. Claim statuses read Undeveloped or Unsupported by rule, with no results.", keep: true },
  "argument-cae.empty": { kind: "empty", text: "No claim is selected. Select a claim in the tree to see its details.", keep: true },
  "argument-cae.partial": { kind: "notice", text: "Block type: not set for one strategy.", keep: true },
  "claim.empty": { kind: "empty", text: "This claim cites no evidence. It is Unsupported. See why under Defeaters or open the Argument page.", ...OPEN_ARG },
  "claim.loading": { kind: "status", text: "Loading the safety case.", mark: "reading" },
  "claim.partial": { kind: "notice", text: "Results for this claim are not available in the published run. Evidence and defeaters are shown. Try the Confidence page.", keep: true },
  "claim.error-validation": { kind: "error", text: "No claim with this id exists in the published case. Open the Argument page and select a claim.", ...OPEN_ARG },
  "confidence.empty": { kind: "empty", text: "The defeater ledger is empty because no published run is available. Reload later or open the Argument page.", action: "Reload" },
  "confidence.error-network": NETWORK("ledger"),
  "confidence.partial": { kind: "notice", text: "Coverage and miles needed: not available in this run.", keep: true },
  "methodology.error-network": NETWORK("methodology"),
  "methodology.partial": { kind: "notice", text: "Priors and spread set: set by the published run. No run is published.", keep: true },
  "sources.empty": { kind: "empty", text: "No sources are listed because the inputs file did not load. Reload the page.", action: "Reload" },
  "sources.error-network": NETWORK("source list"),
  "sources.partial": { kind: "notice", text: "A source lacks a locator: its locator cell reads Not given.", keep: true },
  "standards.empty": { kind: "empty", text: "No standards trace is available because the snapshot has no references. Open the Argument page.", ...OPEN_ARG },
  "standards.error-network": NETWORK("standards trace"),
  "standards.partial": { kind: "notice", text: "Rows marked table of contents only or secondary source have not been checked against the standard itself.", keep: true },

  "owner-panel.empty": { kind: "empty", text: "No runs yet. Set parameters and start a run.", action: "Start run" },
  "owner-panel.loading": { kind: "status", text: "Loading runs.", mark: "loading" },
  "owner-panel.error-network": { kind: "error", text: "The control panel could not reach the API. Check your connection and try again. The public site is not affected.", action: "Try again" },
  "owner-panel.signed-out": { kind: "notice", text: SIGNEDOUT, mark: "loading" },
  "owner-panel.partial": { kind: "error", text: "The run list could not load. The form still works.", action: "Try again", keep: true },
  "owner-panel.error-validation": { kind: "error", text: "Acceptance threshold is outside the allowed range 0.50 to 0.999. Enter a value in range and start the run again.", keep: true },
  "owner-panel.error-busy": { kind: "notice", text: "A run is already in progress. Wait for it to finish, then start yours.", mark: "waiting", keep: true },
  "owner-run.empty": { kind: "empty", text: "No run is published yet, so there is nothing to compare. Publish this run to set the baseline.", action: "Publish run" },
  "owner-run.loading": { kind: "status", text: "Run in progress. This page updates when it finishes.", mark: "developing" },
  "owner-run.error-network": NETWORK("run"),
  "owner-run.signed-out": { kind: "notice", text: SIGNEDOUT, mark: "loading" },
  "owner-run.partial": { kind: "notice", text: "Comparison not available for this run. Parameters and statuses of this run are shown.", keep: true },
  "owner-run.error-validation": { kind: "error", text: "This run was not made on the latest release, so it cannot be published. Start a new run on the release.", action: "Back to control panel", href: "/owner/" },
  "owner-run.error-failed": { kind: "error", text: "The run failed: the sampler did not converge. Check the parameters and start a new run.", action: "Back to control panel", href: "/owner/" },
  "owner-run.error-notfound": { kind: "error", text: "No run with this id exists. Open the control panel and choose a run from the list.", action: "Back to control panel", href: "/owner/" },
  "owner-run.publishing": { kind: "status", text: "Publishing. The public site updates within minutes.", mark: "waiting" },
  "owner-run.published": { kind: "status", text: "Published. Guests now see this run.", mark: "done" },
  "owner-draft.empty": { kind: "empty", text: "The draft has no changes since the latest release. Edit the case in git to see a diff." },
  "owner-draft.no-release-tag": { kind: "empty", text: "No release yet, so there is nothing to compare against." },
  "owner-draft.loading": { kind: "status", text: "Computing the diff.", mark: "loading" },
  "owner-draft.error-network": NETWORK("draft"),
  "owner-draft.signed-out": { kind: "notice", text: SIGNEDOUT, mark: "loading" },
  "owner-draft.partial": { kind: "notice", text: "Coverage change: not available.", keep: true },
  "auth-callback.empty": { kind: "error", text: "Sign-in did not finish. Return to Home and choose Owner sign-in to try again.", action: "Go to Home", href: "/" },
  "auth-callback.loading": { kind: "status", text: "Finishing sign-in.", mark: "loading" },
  "auth-callback.error-network": { kind: "error", text: "Sign-in did not finish. Return to Home and choose Owner sign-in to try again.", action: "Go to Home", href: "/" },
  "auth-callback.signed-out": { kind: "error", text: "Sign-in did not finish. Return to Home and choose Owner sign-in to try again.", action: "Go to Home", href: "/" },
  "auth-callback.permission-denied-user": { kind: "error", text: "Sign-in worked, but this account is not the owner. Sign out, or return to Home.", action: "Go to Home", href: "/" },
  "auth-callback.offline": { kind: "error", text: "Sign-in did not finish while offline. Go to Home works once the link is back.", action: "Go to Home", href: "/" },
};

// owner pages share the denied and redirect copy
for (const s of ["owner-run", "owner-draft"]) STATE_COPY[`${s}.permission-denied-user`] = STATE_COPY["permission-denied-user"];
