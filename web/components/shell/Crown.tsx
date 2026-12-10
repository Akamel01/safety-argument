// Static Crown from the Papyrus brand library (ADR 0020 fallback until papyrus-home#42 ships the living-mark states).
// Never redrawn or animated: it is the shipped /brand/mark.svg.
export function Crown({ size = 34 }: { size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/brand/mark.svg" alt="" width={size} height={size} />;
}
