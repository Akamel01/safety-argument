import { copy } from "@/copy";

type Key = keyof typeof copy;

// A formula set in text, one copy row per line. It scrolls sideways in its own focusable, labelled region instead of widening the page.
export function Formula({ prefix, lines }: { prefix: string; lines: number }) {
  const text = Array.from({ length: lines }, (_, i) => copy[`${prefix}.${"abcdefg"[i]}` as Key].text).join("\n");
  return (
    <pre className="code formula" role="region" aria-label={copy[`${prefix}.label` as Key].text} tabIndex={0}>
      <code>{text}</code>
    </pre>
  );
}
