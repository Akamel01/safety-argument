"use client";

// In-page contents. The links are plain anchors, so they work (and prerender) without scripts; with scripts the target heading also takes focus.
export function Toc({ label, items }: { label: string; items: { id: string; name: string }[] }) {
  return (
    <nav className="toc" aria-label={label}>
      <ul>
        {items.map(({ id, name }) => (
          <li key={id}>
            <a href={`#${id}`} onClick={() => setTimeout(() => document.getElementById(`h-${id}`)?.focus({ preventScroll: true }))}>
              {name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
