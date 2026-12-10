// Static Crown from the Papyrus brand library (ADR 0020 fallback until papyrus-home#42 ships the living-mark states).
// Never redrawn or animated: it is the shipped /brand/mark.svg. Its size is the `--size-crown` token.
export function Crown() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="crown" src="/brand/mark.svg" alt="" />;
}
