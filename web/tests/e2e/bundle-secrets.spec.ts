// S3 bundle-secrets, R1 part (T192, SC-005): gitleaks finds nothing in the repository or in web/out, and the client bundle
// holds no API secret or service key (only public NEXT_PUBLIC_* values).
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { expect, test } from "@playwright/test";

const web = process.cwd();
const root = resolve(web, "..");
const out = join(web, "out");
const config = join(root, ".gitleaks.toml");

function gitleaks(dir: string) {
  return spawnSync("gitleaks", ["dir", dir, "--config", config, "--no-banner"], { encoding: "utf8" });
}

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

test.describe("bundle_secrets", () => {
  test("gitleaks reports zero findings on the repository", () => {
    const r = gitleaks(root);
    expect(r.error, "gitleaks is installed").toBeUndefined();
    expect(r.status, r.stdout + r.stderr).toBe(0);
  });

  test("gitleaks reports zero findings on web/out", () => {
    expect(existsSync(out), "build first").toBe(true);
    const r = gitleaks(out);
    expect(r.error, "gitleaks is installed").toBeUndefined();
    expect(r.status, r.stdout + r.stderr).toBe(0);
  });

  test("the client bundle has no API secret or service key", () => {
    const text = files(out).filter((p) => /\.(js|html|txt|json|map)$/.test(p));
    expect(text.length).toBeGreaterThan(5);
    const secretName = /\b(?!NEXT_PUBLIC_)[A-Z][A-Z0-9_]*(?:SECRET|SERVICE_ROLE|SERVICE_KEY|API_KEY|PRIVATE_KEY|PASSWORD|CLOUDFLARE_API_TOKEN|ACCESS_TOKEN)\b/;
    const keyShape = /sk-[A-Za-z0-9]{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}|service_role/;
    for (const p of text) {
      const t = readFileSync(p, "utf8");
      expect(t, `${p}: secret-like name`).not.toMatch(secretName);
      expect(t, `${p}: secret-like value`).not.toMatch(keyShape);
    }
  });
});
