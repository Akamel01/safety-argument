"use client";

// In-page contents. The links are plain anchors, so they work (and prerender) without scripts.
// With scripts the jump is done here: scroll to the section, record the hash, and focus the heading (browsers differ on whether an anchor jump moves focus).
export function Toc({ label, items }: { label: string; items: { id: string; name: string }[] }) {
  const jump = (e: React.MouseEvent, id: string) => {
    const head = document.getElementById(`h-${id}`);
    if (!head) return;
    e.preventDefault();
    head.scrollIntoView();
    history.pushState(null, "", `#${id}`);
    head.focus({ preventScroll: true });
  };
  return (
    <nav className="toc" aria-label={label}>
      <ul>
        {items.map(({ id, name }) => (
          <li key={id}>
            <a href={`#${id}`} onClick={(e) => jump(e, id)}>
              {name}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
