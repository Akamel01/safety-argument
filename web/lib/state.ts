// T015: the ?state=<state> switch. Active only when the build sets NEXT_PUBLIC_STATE_SWITCH=1; a no-op otherwise,
// so a production build always shows the ideal page and renders no switch.
export const SWITCH_ON = process.env.NEXT_PUBLIC_STATE_SWITCH === "1";

/** The state to render: the ?state= value when the switch is on and the screen has that state, else "ideal". */
export function parseState(raw: string | null, allowed: readonly string[]): string {
  return SWITCH_ON && raw !== null && allowed.includes(raw) ? raw : "ideal";
}
