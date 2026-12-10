import { copy } from "@/copy";

export function Footer() {
  return (
    <footer className="foot-site">
      <p>{copy["common.disclaimer"].text}</p>
      <p className="proto">{copy["common.prototype"].text}</p>
    </footer>
  );
}
