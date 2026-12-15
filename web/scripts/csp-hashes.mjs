// Runs after `next build` (npm postbuild; T128, FR-054, SC-012, ADR 0018): sha256 of every inline script and inline
// <style> in out/, and out/_headers for Workers static assets. It is written to out/, never public/, because public/
// is copied before the hashes exist. One CSP rule per page keeps each line under the 2,000-character limit.
// Fallback (ADR 0018): a guest page whose CSP line still does not fit gets 'unsafe-inline' for scripts, with a warning
// for the ADR's residual-risk note; an owner page that does not fit fails the build. Usage: node scripts/csp-hashes.mjs [out]
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const out = join(process.cwd(), process.argv[2] ?? "out");
const MAX_LINE = 2000;
const MAX_RULES = 100;

const walk = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : n.endsWith(".html") ? [p] : [];
  });

const route = (file) => {
  const rel = relative(out, file).split(sep).join("/");
  return rel === "index.html" ? "/" : rel.endsWith("/index.html") ? `/${rel.slice(0, -"index.html".length)}` : `/${rel}`;
};
const hash = (s) => `'sha256-${createHash("sha256").update(s).digest("base64")}'`;
const all = (html, rx) => [...html.matchAll(rx)].map((m) => m[1]);

// owner pages (R2) may reach the API and Supabase; guest pages connect to self only
const ownerConnect = ["'self'", process.env.CSP_API_ORIGIN, process.env.CSP_SUPABASE_ORIGIN].filter(Boolean).join(" ");

function csp(path, html, unsafeScripts) {
  const owner = path.startsWith("/owner");
  const scripts = unsafeScripts ? ["'unsafe-inline'"] : [...new Set(all(html, /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g).map(hash))];
  const styles = [...new Set(all(html, /<style[^>]*>([\s\S]*?)<\/style>/g).map(hash))];
  return [
    "default-src 'self'",
    `script-src 'self' ${scripts.join(" ")}`.trim(),
    `style-src 'self' ${styles.join(" ")}`.trim(),
    "img-src 'self' data:",
    `connect-src ${owner ? ownerConnect : "'self'"}`,
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join("; ");
}

const rules = [
  [
    "/*",
    [
      "Strict-Transport-Security: max-age=31536000",
      "X-Content-Type-Options: nosniff",
      "Referrer-Policy: strict-origin-when-cross-origin",
      "Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    ],
  ],
];
for (const file of walk(out).sort()) {
  const path = route(file);
  const html = readFileSync(file, "utf8");
  let line = `Content-Security-Policy: ${csp(path, html, false)}`;
  if (line.length > MAX_LINE) {
    if (path.startsWith("/owner")) throw new Error(`csp-hashes: ${path}: CSP line is ${line.length} characters; owner pages stay strict`);
    console.warn(`csp-hashes: ${path}: ${line.length} characters, falling back to 'unsafe-inline' for scripts (record in ADR 0018)`);
    line = `Content-Security-Policy: ${csp(path, html, true)}`;
  }
  rules.push([path, [line]]);
}
if (rules.length > MAX_RULES) throw new Error(`csp-hashes: ${rules.length} rules; Workers allows ${MAX_RULES} (ADR 0018 fallback needed)`);

writeFileSync(join(out, "_headers"), rules.map(([p, hs]) => `${p}\n${hs.map((h) => `  ${h}`).join("\n")}\n`).join("\n"));
console.log(`csp-hashes: ${rules.length - 1} pages, out/_headers written`);
