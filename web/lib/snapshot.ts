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
  return data as Snapshot;
}
