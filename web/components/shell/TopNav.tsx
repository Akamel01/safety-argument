"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { copy } from "@/copy";

// R1 nav: no Owner item (it arrives in R2).
const item = (href: string, key: keyof typeof copy) => ({ href, name: copy[key].text });
export const HOME = item("/", "common.nav.home");
export const ARGUMENT = item("/argument/", "common.nav.argument");
export const CONFIDENCE = item("/confidence/", "common.nav.confidence");
export const STANDARDS = item("/standards/", "common.nav.standards");
export const METHODOLOGY = item("/methodology/", "common.nav.methodology");
export const SOURCES = item("/sources/", "common.nav.sources");
const TOP = [HOME, ARGUMENT, CONFIDENCE, STANDARDS, METHODOLOGY, SOURCES];

export function useCurrent() {
  const path = usePathname();
  return (href: string) => ((href === "/" ? path === "/" : path.startsWith(href)) ? ("page" as const) : undefined);
}

export function TopNav() {
  const cur = useCurrent();
  return (
    <nav className="nav-top" aria-label={copy["shell.nav.main"].text}>
      <ul>
        {TOP.map(({ href, name }) => (
          <li key={href}>
            <Link href={href} aria-current={cur(href)}>
              {name}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
