"use client";
import { usePathname } from "next/navigation";
import { ErrorState } from "@/components/ui/ErrorState";
import { copy } from "@/copy";

// An unknown route (the static host serves this as 404.html). Under /claims/ it is the claim screen's own state (claim.error.notfound).
// The prerendered HTML is the generic sentence, so it reads the same with scripts off.
export default function NotFound() {
  const claim = usePathname().startsWith("/claims/");
  return (
    <div className="page">
      <h1 className="vh">{copy["common.error.notfound"].text}</h1>
      <ErrorState variant={claim ? "claimNotfound" : "notfound"} />
    </div>
  );
}
