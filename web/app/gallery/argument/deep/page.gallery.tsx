import { DEEP } from "@/lib/fixtures/argument";
import { Demo } from "../Demo";

export default function Page() {
  return <Demo view="gsn" data={DEEP} />;
}
