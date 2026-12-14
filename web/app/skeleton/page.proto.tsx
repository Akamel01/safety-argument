import { readFileSync } from "node:fs";
import { join } from "node:path";

// ponytail: untyped read of the stub snapshot; ticket 02 adds the typed, validated loader
const snapshot = JSON.parse(readFileSync(join(process.cwd(), "data/snapshot.json"), "utf8")) as {
  elements: { id: string; type: string }[];
};

export default function Home() {
  const claims = snapshot.elements.filter((e) => e.type === "claim");
  return (
    <>
      <h1>Safety argument: walking skeleton</h1>
      <ul>
        {claims.map((c) => (
          <li key={c.id}>{c.id}</li>
        ))}
      </ul>
    </>
  );
}
