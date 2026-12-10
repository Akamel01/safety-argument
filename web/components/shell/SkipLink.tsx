import { copy } from "@/copy";

export function SkipLink() {
  return (
    <a className="skip" href="#main">
      {copy["shell.skip"].text}
    </a>
  );
}
