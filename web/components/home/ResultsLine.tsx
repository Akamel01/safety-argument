// The developed branch's tally (copy home.results). Plain text, not a live region. Absent when there is no published run.
export function ResultsLine({ line }: { line: string | null }) {
  return line ? <p>{line}</p> : null;
}
