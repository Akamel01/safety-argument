import { copy } from "@/copy";
import { fill } from "./fill";

// Copy for the non-ideal states. Every sentence comes from docs/ui/02-ia/microcopy.csv through web/copy (build-copy.mjs);
// this file only picks a key per "<screen>.<state>" and adds the href and the placeholder values the prototype uses.
// Keyed "<screen>.<state>" first, then "<state>". A state with no entry renders the ideal page.
export type Spec = {
  kind: "status" | "error" | "empty" | "notice";
  text: string;
  action?: string;
  href?: string;
  mark?: string;
  keep?: boolean; // show the ideal page under it
};

export const DISCLAIMER = copy["common.disclaimer"].text;


type Key = keyof typeof copy;
type More = Partial<Spec> & { vars?: Record<string, string> };
// the csv row's text (and its action, unless `action: undefined` is passed) plus the prototype's extras
const e = (kind: Spec["kind"], key: Key, { vars, ...more }: More = {}): Spec => {
  const { text, action } = copy[key] as { text: string; action?: string };
  return { kind, text: fill(text, vars), ...(action ? { action } : {}), ...more };
};

const OPEN_ARG = { href: "/argument/" };
const HOME = { href: "/" };
const OWNER = { href: "/owner/" };

export const STATE_COPY: Record<string, Spec> = {
  loading: e("status", "common.loading"),
  "error-network": e("error", "common.error.network"),
  offline: e("notice", "common.offline", { mark: "waiting", keep: true }),
  "permission-denied-guest": e("notice", "owner.signedout", { mark: "loading" }),
  "permission-denied-user": e("error", "owner.denied"),

  "home.empty": e("empty", "home.empty", OPEN_ARG),
  "home.partial": e("notice", "state.home.partial", { keep: true }),
  "argument-gsn.empty": e("empty", "argument.empty.selection", { keep: true }),
  "argument-gsn.partial": e("notice", "state.argument-gsn.partial", { keep: true }),
  "argument-cae.empty": e("empty", "argument.empty.selection", { keep: true }),
  "argument-cae.partial": e("notice", "state.argument-cae.partial", { keep: true }),
  "claim.empty": e("empty", "claim.empty.evidence", { vars: { status_word: "Unsupported" }, ...OPEN_ARG }),
  "claim.loading": e("status", "common.loading", { mark: "reading" }),
  "claim.partial": e("notice", "claim.partial", { action: undefined, keep: true }),
  "claim.error-validation": e("error", "claim.error.notfound", OPEN_ARG),
  "confidence.empty": e("empty", "confidence.ledger.empty"),
  "confidence.error-network": e("error", "confidence.error.network"),
  "confidence.partial": e("notice", "state.confidence.partial", { keep: true }),
  "methodology.error-network": e("error", "methodology.error.network"),
  "methodology.partial": e("notice", "state.methodology.partial", { keep: true }),
  "sources.empty": e("empty", "sources.empty"),
  "sources.error-network": e("error", "sources.error.network"),
  "sources.partial": e("notice", "state.sources.partial", { keep: true }),
  "standards.empty": e("empty", "standards.empty", OPEN_ARG),
  "standards.error-network": e("error", "standards.error.network"),
  "standards.partial": e("notice", "standards.notice.unchecked", { keep: true }),

  "owner-panel.empty": e("empty", "owner.run.empty"),
  "owner-panel.loading": e("status", "state.owner-panel.loading", { mark: "loading" }),
  "owner-panel.error-network": e("error", "owner.error.network"),
  "owner-panel.signed-out": e("notice", "owner.signedout", { mark: "loading" }),
  "owner-panel.partial": e("error", "state.owner-panel.partial", { keep: true }),
  "owner-panel.error-validation": e("error", "owner.error.validation", { vars: { field: "Acceptance threshold", range: "0.50 to 0.999" }, keep: true }),
  "owner-panel.error-busy": e("notice", "owner.run.busy", { mark: "waiting", keep: true }),
  "owner-run.empty": e("empty", "run.compare.nopublished"),
  "owner-run.loading": e("status", "run.state.running", { mark: "developing" }),
  "owner-run.error-network": e("error", "run.error.network"),
  "owner-run.signed-out": e("notice", "owner.signedout", { mark: "loading" }),
  "owner-run.partial": e("notice", "state.owner-run.partial", { keep: true }),
  "owner-run.error-validation": e("error", "run.error.notrelease", OWNER),
  "owner-run.error-failed": e("error", "run.state.failed", { vars: { reason: "the sampler did not converge" }, ...OWNER }),
  "owner-run.error-notfound": e("error", "run.error.notfound", OWNER),
  "owner-run.publishing": e("status", "run.publish.pending", { mark: "waiting" }),
  "owner-run.published": e("status", "state.owner-run.published", { mark: "done" }),
  "owner-draft.empty": e("empty", "draft.empty"),
  "owner-draft.no-release-tag": e("empty", "draft.norelease"),
  "owner-draft.loading": e("status", "state.owner-draft.loading", { mark: "loading" }),
  "owner-draft.error-network": e("error", "draft.error.network"),
  "owner-draft.signed-out": e("notice", "owner.signedout", { mark: "loading" }),
  "owner-draft.partial": e("notice", "state.owner-draft.partial", { keep: true }),
  "auth-callback.empty": e("error", "auth.callback.error", HOME),
  "auth-callback.loading": e("status", "auth.callback.working", { mark: "loading" }),
  "auth-callback.error-network": e("error", "auth.callback.error", HOME),
  "auth-callback.signed-out": e("error", "auth.callback.error", HOME),
  "auth-callback.permission-denied-user": e("error", "auth.callback.denied", HOME),
  "auth-callback.offline": e("error", "state.auth-callback.offline", HOME),
};

// owner pages share the denied and redirect copy
for (const s of ["owner-run", "owner-draft"]) STATE_COPY[`${s}.permission-denied-user`] = STATE_COPY["permission-denied-user"];
