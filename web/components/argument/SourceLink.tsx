import { copy } from "@/copy";
import { Link } from "@/components/ui/Link";

// Citation, locator, the URL as a Link, and a "secondary" tag where the source was not read in full.
export function SourceLink({ cite, locator, url, secondary }: { cite: string; locator: string; url: string; secondary?: boolean }) {
  return (
    <span className="srclink">
      <cite>{cite}</cite>, <span data-locator>{locator}</span>. <Link href={url}>{copy["claim.source.link"].text}</Link>
      {secondary ? <span className="tag">{copy["sources.tag.secondary"].text}</span> : null}
    </span>
  );
}
