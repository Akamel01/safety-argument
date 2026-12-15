// S3 csp_header_present (T126, FR-054, SC-012, ADR 0018): the build writes web/out/_headers (Workers static assets) after
// `next build`. The preview server does not read it, so this spec reads the file and applies its rules to every built
// page the way Workers does: a rule is a path pattern line followed by indented headers; `*` is a splat.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { expect, test } from "@playwright/test";

const out = join(process.cwd(), "out");

function htmlFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return htmlFiles(p);
    return n.endsWith(".html") ? [p] : [];
  });
}

function routeOf(file: string): string {
  const rel = relative(out, file).split(sep).join("/");
  return rel === "index.html" ? "/" : rel.endsWith("/index.html") ? `/${rel.slice(0, -"index.html".length)}` : `/${rel}`;
}

type Rule = { pattern: string; headers: [string, string][] };
function parseHeaders(text: string): Rule[] {
  const rules: Rule[] = [];
  for (const line of text.split("\n")) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    if (/^\s/.test(line)) {
      const i = line.indexOf(":");
      rules.at(-1)!.headers.push([line.slice(0, i).trim().toLowerCase(), line.slice(i + 1).trim()]);
    } else rules.push({ pattern: line.trim(), headers: [] });
  }
  return rules;
}

function matches(pattern: string, route: string): boolean {
  const rx = new RegExp(`^${pattern.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*")}$`);
  return rx.test(route);
}

function headersFor(rules: Rule[], route: string): Map<string, string[]> {
  const h = new Map<string, string[]>();
  for (const r of rules.filter((r) => matches(r.pattern, route))) {
    for (const [k, v] of r.headers) h.set(k, [...(h.get(k) ?? []), v]);
  }
  return h;
}

function directives(csp: string): Map<string, string[]> {
  const d = new Map<string, string[]>();
  for (const part of csp.split(";")) {
    const [name, ...vals] = part.trim().split(/\s+/);
    if (name) d.set(name, vals);
  }
  return d;
}

const sha = (s: string) => `'sha256-${createHash("sha256").update(s).digest("base64")}'`;
const inlineScripts = (html: string) => [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);

test.describe("csp_header_present", () => {
  test("_headers is built into out, not copied from public, and fits the Workers limits", () => {
    expect(existsSync(join(process.cwd(), "public/_headers")), "public/_headers would be copied before the hashes exist").toBe(false);
    expect(existsSync(join(out, "_headers")), "out/_headers").toBe(true);
    const text = readFileSync(join(out, "_headers"), "utf8");
    expect(Math.max(...text.split("\n").map((l) => l.length))).toBeLessThanOrEqual(2000);
    expect(parseHeaders(text).length).toBeLessThanOrEqual(100);
  });

  test("every built page carries the full header set; scripts are hash-listed, never unsafe-inline", () => {
    const rules = parseHeaders(readFileSync(join(out, "_headers"), "utf8"));
    const files = htmlFiles(out);
    expect(files.length).toBeGreaterThan(5);
    for (const f of files) {
      const route = routeOf(f);
      const h = headersFor(rules, route);
      const csps = h.get("content-security-policy") ?? [];
      expect(csps.length, `${route}: exactly one Content-Security-Policy`).toBe(1);
      const d = directives(csps[0]);
      const owner = route.startsWith("/owner");

      expect(d.get("default-src"), route).toEqual(["'self'"]);
      const script = d.get("script-src") ?? [];
      expect(script, `${route}: script-src`).toContain("'self'");
      expect(script, `${route}: no unsafe-inline in script-src`).not.toContain("'unsafe-inline'");
      for (const s of inlineScripts(readFileSync(f, "utf8"))) {
        expect(script, `${route}: inline script without a matching hash`).toContain(sha(s));
      }
      expect(d.get("img-src"), route).toEqual(["'self'", "data:"]);
      const style = d.get("style-src") ?? [];
      expect(style, `${route}: style-src`).toContain("'self'");
      expect(style, `${route}: no unsafe-inline in style-src`).not.toContain("'unsafe-inline'");
      expect(d.get("frame-ancestors"), route).toEqual(["'none'"]);
      expect(d.get("object-src"), route).toEqual(["'none'"]);
      expect(d.get("base-uri"), route).toEqual(["'none'"]);
      expect(d.get("form-action"), route).toEqual(["'self'"]);
      if (owner) expect(d.get("connect-src")?.[0], route).toBe("'self'"); // plus the API and Supabase origins, owner pages only
      else expect(d.get("connect-src"), `${route}: guest pages connect to self only`).toEqual(["'self'"]);

      expect(h.get("strict-transport-security")?.[0], `${route}: HSTS`).toMatch(/max-age=\d{7,}/);
      expect(h.get("x-content-type-options"), route).toEqual(["nosniff"]);
      expect(h.get("referrer-policy")?.length, `${route}: Referrer-Policy`).toBe(1);
      expect(h.get("permissions-policy")?.length, `${route}: Permissions-Policy`).toBe(1);
    }
  });

  test("a page with an inline script that has no hash is caught", () => {
    const script = "self.__next_f.push([1,\"x\"])";
    expect(inlineScripts(`<p></p><script>${script}</script><script src="/a.js"></script>`)).toEqual([script]);
    expect(["'self'", sha("other")]).not.toContain(sha(script));
  });
});
