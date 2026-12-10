import { readFileSync } from "node:fs";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020";
import type { Snapshot } from "./snapshot.types";

// Build-time only (static export): validates web/data/snapshot.json against schema/snapshot.schema.json; throws, so the build fails, when invalid.
export function loadSnapshot(path = join(process.cwd(), "data/snapshot.json")): Snapshot {
  const schema = JSON.parse(readFileSync(join(process.cwd(), "../schema/snapshot.schema.json"), "utf8"));
  const data = JSON.parse(readFileSync(path, "utf8"));
  const validate = new Ajv2020({ allErrors: true }).compile(schema);
  if (!validate(data)) {
    const msg = (validate.errors ?? []).map((e) => `${e.instancePath || "/"} ${e.message}`).join("\n");
    throw new Error(`${path}: snapshot does not match schema/snapshot.schema.json\n${msg}`);
  }
  // a link to an element the snapshot does not carry is a broken case, not an empty one: fail the build
  const snap = data as Snapshot;
  const ids = new Set(snap.elements.map((e) => e.id));
  const dangling = snap.elements.flatMap((e) => [...(e.supportedBy ?? []), ...(e.inContextOf ?? [])].filter((c) => !ids.has(c)).map((c) => `${e.id} -> ${c}`));
  if (dangling.length) throw new Error(`${path}: links to elements that are not in the snapshot: ${dangling.join(", ")}`);
  return snap;
}

// T077: the snapshots the home screen may show. The ideal one is the assembled web/data/snapshot.json. The empty and partial
// fixtures load only when the build sets NEXT_PUBLIC_STATE_SWITCH=1 (the prototype ?state= switch); a plain build never reads them.
export function loadStateSnapshots(): { ideal: Snapshot; empty?: Snapshot; partial?: Snapshot } {
  const ideal = loadSnapshot();
  if (process.env.NEXT_PUBLIC_STATE_SWITCH !== "1") return { ideal };
  const fixture = (name: string) => loadSnapshot(join(process.cwd(), "../tests/fixtures", name));
  return { ideal, empty: fixture("snapshot.empty.json"), partial: fixture("snapshot.partial.json") };
}
