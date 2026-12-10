import { copy } from "@/copy";

export function Footer() {
  return (
    <footer className="foot-site">
      <p>{copy["common.disclaimer"].text}</p>
      <p className="proto">Prototype: every number and status on these pages is a hand-made fixture, not a result of any run.</p>
    </footer>
  );
}
