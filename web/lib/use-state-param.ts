"use client";
import { useSearchParams } from "next/navigation";
import { SWITCH_ON } from "./state";

// Reading search params makes a statically exported page bail out to client rendering (the server HTML is thrown away and
// rebuilt after hydration: a late LCP and layout shift). A plain build has no ?state= switch, so it must not read them.
function useStateParamOn(): string | null {
  return useSearchParams().get("state");
}
function useStateParamOff(): string | null {
  return null;
}
export const useStateParam: () => string | null = SWITCH_ON ? useStateParamOn : useStateParamOff;
