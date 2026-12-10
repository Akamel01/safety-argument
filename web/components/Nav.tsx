"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const TOP = [["/", "Home"], ["/argument/", "Argument"], ["/confidence/", "Confidence"], ["/standards/", "Standards"], ["/methodology/", "Methodology"], ["/sources/", "Sources"]] as const;
const BOTTOM = [["/", "Home"], ["/argument/", "Argument"], ["/confidence/", "Confidence"], ["/methodology/", "Methodology"]] as const;
const MORE = [["/sources/", "Sources"], ["/standards/", "Standards"], ["/owner/", "Owner sign-in"]] as const;

function useCurrent() {
  const path = usePathname();
  return (href: string) => ((href === "/" ? path === "/" : path.startsWith(href)) ? "page" : undefined);
}

export function TopNav() {
  const cur = useCurrent();
  return (
    <nav className="nav-top" aria-label="Main">
      <ul>
        {TOP.map(([href, name]) => (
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

export function BottomNav() {
  const cur = useCurrent();
  const [more, setMore] = useState(false);
  return (
    <nav className="nav-bot" aria-label="Main (phone)">
      {more ? (
        <ul className="more">
          {MORE.map(([href, name]) => (
            <li key={href}>
              <Link href={href} aria-current={cur(href)} onClick={() => setMore(false)}>
                {name}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <ul className="bar">
        {BOTTOM.map(([href, name]) => (
          <li key={href}>
            <Link href={href} aria-current={cur(href)}>
              {name}
            </Link>
          </li>
        ))}
        <li>
          <button type="button" aria-expanded={more} onClick={() => setMore(!more)}>
            More
          </button>
        </li>
      </ul>
    </nav>
  );
}
