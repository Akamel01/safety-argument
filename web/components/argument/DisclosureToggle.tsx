import { ChevronRight } from "lucide-react";

// Button with aria-expanded; the chevron turns over a transition (not an animation). Hit target is 44.
export function DisclosureToggle({ open, onToggle, controls, label }: { open: boolean; onToggle: () => void; controls: string; label: string }) {
  return (
    <button type="button" className="dtog" aria-expanded={open} aria-controls={controls} aria-label={label} onClick={onToggle}>
      <ChevronRight className="ic" strokeWidth={1.5} aria-hidden="true" />
    </button>
  );
}
