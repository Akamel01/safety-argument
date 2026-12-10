"use client";
import Link from "next/link";
import { useState } from "react";
import { copy } from "@/copy";
import { ARGUMENT, CONFIDENCE, HOME, METHODOLOGY, SOURCES, STANDARDS, useCurrent } from "./TopNav";

// 5 items: four links and More. Standards sits under More so the bar stays at 5 (navigation.md).
const BAR = [HOME, ARGUMENT, CONFIDENCE, METHODOLOGY];
const MORE = [SOURCES, STANDARDS];

export function BottomNav() {
  const cur = useCurrent();
  const [more, setMore] = useState(false);
  return (
    <nav className="nav-bot" aria-label={copy["shell.nav.phone"].text}>
      {more ? (
        <ul className="more">
          {MORE.map(({ href, name }) => (
            <li key={href}>
              <Link href={href} aria-current={cur(href)} onClick={() => setMore(false)}>
                {name}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <ul className="bar">
        {BAR.map(({ href, name }) => (
          <li key={href}>
            <Link href={href} aria-current={cur(href)}>
              {name}
            </Link>
          </li>
        ))}
        <li>
          <button type="button" aria-expanded={more} onClick={() => setMore(!more)}>
            {copy["common.nav.more"].text}
          </button>
        </li>
      </ul>
    </nav>
  );
}
