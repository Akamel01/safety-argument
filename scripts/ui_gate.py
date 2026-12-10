#!/usr/bin/env python3
# ruff: noqa: E501  (vendored from the idea-to-production UI gate template; long lines kept as shipped)
"""Deterministic UI gates (U8 a, h, j, k and the U5 matrix). Stdlib only.

Usage: python3 -I scripts/ui_gate.py [--root DIR] [--scale S|M|L] [--papyrus] CHECK [CHECK ...]
CHECK: matrix | tokens | contrast | coverage | all
UI scale (not the risk tier) defaults to the `UI scale: <S|M|L>` line in docs/ui/00-brief.md, else M.
Exit 0 when every check passes, 1 otherwise. Self-test: --selftest
"""
import argparse
import csv
import json
import os
import re
import sys
import tempfile

UI = "docs/ui"
MATRIX = f"{UI}/05-screens/matrix.csv"
TOKENS = f"{UI}/04-system/tokens"
PAIRS = f"{UI}/04-system/contrast-pairs.csv"
LIVING_MARK = {"idle", "loading", "thinking", "reading", "searching", "waiting", "developing", "done"}
STATES = {
    "S": ["ideal", "empty", "loading", "error-network", "signed-out"],
    "M": ["partial", "error-validation", "permission-denied", "offline", "extreme-content"],
    "L": ["rtl", "pseudo-locale"],
}
SKIP_DIRS = {".git", "node_modules", "dist", "build", ".next", "out", "coverage", "docs", "tests", "test", "e2e", "__pycache__", ".venv", "venv", ".claude"}
SRC_EXT = (".css", ".scss", ".sass", ".less", ".tsx", ".jsx", ".ts", ".js", ".vue", ".svelte", ".html", ".astro")
TEST_HINT = re.compile(r"(^|/)(tests?|e2e|__tests__)/|\.(spec|test)\.")
RAW = [
    (re.compile(r"(?<![\w&/])#[0-9a-fA-F]{3,8}\b(?![\w-])"), "raw hex colour"),
    (re.compile(r"\b(rgba?|hsla?|oklch|oklab|lab|lch)\("), "raw colour function"),
    (re.compile(r"font-family\s*:\s*(?!var\()"), "raw font-family"),
    (re.compile(r"fontFamily\s*:\s*['\"]"), "raw fontFamily"),
    (re.compile(r"cubic-bezier\("), "raw cubic-bezier"),
    (re.compile(r"transition\s*:\s*all\b"), "transition: all"),
]
ALLOW = "ui-gate-allow"


def read_csv(path):
    with open(path, newline="") as f:
        return list(csv.DictReader(f))


# ---------- matrix (U5) ----------
def check_matrix(root, tier, papyrus):
    errs = []
    path = os.path.join(root, MATRIX)
    if not os.path.isfile(path):
        return [f"missing {MATRIX}"]
    rows = read_csv(path)
    need = STATES["S"] + (STATES["M"] if tier in "ML" else []) + (STATES["L"] if tier == "L" else [])
    screens = {}
    for i, r in enumerate(rows, 2):
        screen, state = (r.get("screen") or "").strip(), (r.get("state") or "").strip()
        spec, mark = (r.get("spec") or "").strip(), (r.get("living_mark") or "").strip()
        if not screen or not state:
            errs.append(f"matrix.csv:{i}: screen and state are required")
            continue
        screens.setdefault(screen, set()).add(state)
        if not spec or spec.upper() == "N/A" or re.fullmatch(r"N/A:\s*", spec, re.I):
            errs.append(f"{screen}.{state}: blank cell (write a spec line or 'N/A: <reason>')")
        if papyrus:
            if mark and mark not in LIVING_MARK:
                errs.append(f"{screen}.{state}: living_mark '{mark}' is not one of the eight living-mark states")
            if state == "loading" and not spec.upper().startswith("N/A") and not mark:
                errs.append(f"{screen}.loading: Papyrus loading states name their living-mark state")
    for screen, have in screens.items():
        for s in need:
            if not any(h == s or h.startswith(s + "-") for h in have):
                errs.append(f"{screen}: missing required state '{s}' (UI scale {tier})")
        if not os.path.isfile(os.path.join(root, UI, "05-screens", f"{screen}.md")):
            errs.append(f"{screen}: no screen spec 05-screens/{screen}.md")
    if not screens:
        errs.append("matrix.csv has no rows")
    return errs


# ---------- tokens (U8 a, h) ----------
def walk_sources(root):
    for d, dirs, files in os.walk(root):
        dirs[:] = [x for x in dirs if x not in SKIP_DIRS]
        for f in files:
            p = os.path.join(d, f)
            rel = os.path.relpath(p, root)
            if f.endswith(SRC_EXT) and not TEST_HINT.search(rel) and "token" not in f.lower() and "/brand/" not in f"/{rel}":
                yield rel


def check_tokens(root, tier, papyrus):
    errs = []
    for rel in walk_sources(root):
        with open(os.path.join(root, rel), errors="ignore") as f:
            for n, line in enumerate(f, 1):
                if ALLOW in line:
                    continue
                for rx, what in RAW:
                    if rx.search(line):
                        errs.append(f"{rel}:{n}: {what} (use a token)")
                if papyrus and "@keyframes" in line:
                    errs.append(f"{rel}:{n}: @keyframes outside the brand library (no new animation)")
    errs += check_token_files(root)
    return errs


def flatten(node, prefix=""):
    out = {}
    if isinstance(node, dict):
        if "$value" in node:
            out[prefix] = node
        else:
            for k, v in node.items():
                if not k.startswith("$"):
                    out.update(flatten(v, f"{prefix}.{k}" if prefix else k))
    return out


def load_token_sets(root):
    """Return (base, light, dark): dicts of token path -> token. Files named *dark* are the dark mode."""
    base, light, dark = {}, {}, {}
    d = os.path.join(root, TOKENS)
    if not os.path.isdir(d):
        return None
    for f in sorted(os.listdir(d)):
        if not f.endswith(".json"):
            continue
        with open(os.path.join(d, f)) as fh:
            toks = flatten(json.load(fh))
        if "dark" in f.lower():
            dark.update(toks)
        elif "light" in f.lower():
            light.update(toks)
        else:
            base.update(toks)
    return base, light, dark


def resolve(path, mode, base, seen=()):
    tok = mode.get(path) or base.get(path)
    if tok is None:
        raise KeyError(path)
    v = tok["$value"]
    if isinstance(v, str) and re.fullmatch(r"\{[^}]+\}", v):
        if path in seen:
            raise ValueError(f"alias loop at {path}")
        return resolve(v[1:-1], mode, base, seen + (path,))
    return v


def check_token_files(root):
    sets = load_token_sets(root)
    if sets is None:
        return [f"missing {TOKENS}/"]
    base, light, dark = sets
    errs = []
    if not dark:
        errs.append("no dark token file (*dark*.tokens.json): every semantic colour needs light and dark")
    lc = {p for p, t in light.items() if t.get("$type") == "color"}
    dc = {p for p, t in dark.items() if t.get("$type") == "color"}
    for p in sorted(lc ^ dc) if dark else []:
        errs.append(f"token {p}: defined in only one of light and dark")
    for mode in (light, dark, {}):
        for p in mode or base:
            try:
                resolve(p, mode, base)
            except (KeyError, ValueError) as e:
                errs.append(f"token {p}: unresolved alias {e}")
    return sorted(set(errs))


# ---------- contrast (U8 k) ----------
def to_rgb(v):
    if isinstance(v, dict):
        if v.get("hex"):
            v = v["hex"]
        elif v.get("colorSpace") == "srgb":
            return [float(c) for c in v["components"][:3]]
        else:
            raise ValueError(f"colour space {v.get('colorSpace')} needs a hex fallback")
    h = v.lstrip("#")
    if len(h) in (3, 4):
        h = "".join(c * 2 for c in h[:3])
    return [int(h[i : i + 2], 16) / 255 for i in (0, 2, 4)]


def luminance(rgb):
    lin = [c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in rgb]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def ratio(a, b):
    la, lb = sorted((luminance(to_rgb(a)), luminance(to_rgb(b))), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def check_contrast(root, tier, papyrus):
    sets = load_token_sets(root)
    path = os.path.join(root, PAIRS)
    if sets is None or not os.path.isfile(path):
        return [f"missing {PAIRS} or {TOKENS}/"]
    base, light, dark = sets
    errs = []
    for r in read_csv(path):
        fg, bg, need = r["foreground"].strip(), r["background"].strip(), float(r["min"])
        for name, mode in (("light", light), ("dark", dark)):
            try:
                got = ratio(resolve(fg, mode, base), resolve(bg, mode, base))
            except (KeyError, ValueError) as e:
                errs.append(f"{fg} on {bg} ({name}): {e}")
                continue
            if got + 1e-9 < need:
                errs.append(f"{fg} on {bg} ({name}): {got:.2f}:1 < {need}:1")
    return errs


# ---------- coverage (U8 j) ----------
def check_coverage(root, tier, papyrus):
    path = os.path.join(root, MATRIX)
    if not os.path.isfile(path):
        return [f"missing {MATRIX}"]
    cells = [f"{r['screen'].strip()}.{r['state'].strip()}" for r in read_csv(path) if not (r.get("spec") or "").strip().upper().startswith("N/A")]
    text = []
    for d, dirs, files in os.walk(root):
        dirs[:] = [x for x in dirs if x not in {".git", "node_modules", "dist", "build"}]
        for f in files:
            rel = os.path.relpath(os.path.join(d, f), root)
            if TEST_HINT.search(rel) and f.endswith((".ts", ".tsx", ".js", ".jsx", ".py", ".mjs")):
                with open(os.path.join(d, f), errors="ignore") as fh:
                    text.append(fh.read())
    blob = "\n".join(text)
    return [f"cell {c}: no test names it" for c in cells if c not in blob]


CHECKS = {"matrix": check_matrix, "tokens": check_tokens, "contrast": check_contrast, "coverage": check_coverage}


def brief_tier(root):
    p = os.path.join(root, UI, "00-brief.md")
    if os.path.isfile(p):
        m = re.search(r"^\W*(?:ui\s+)?scale\W*\s*([SML])\b", open(p).read(), re.I | re.M)
        if m:
            return m.group(1).upper()
    return "M"


def run(root, names, tier=None, papyrus=False, out=sys.stdout):
    tier = tier or brief_tier(root)
    names = list(CHECKS) if "all" in names else names
    failed = 0
    for n in names:
        errs = CHECKS[n](root, tier, papyrus)
        print(f"{n}: {'pass' if not errs else f'FAIL ({len(errs)})'}", file=out)
        for e in errs[:200]:
            print(f"  {e}", file=out)
        failed += bool(errs)
    return 1 if failed else 0


def selftest():
    import io

    def write(root, rel, text):
        p = os.path.join(root, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w") as f:
            f.write(text)

    with tempfile.TemporaryDirectory() as root:
        rows = "screen,state,spec,living_mark\n" + "".join(f"home,{s},shows it,{'thinking' if s == 'loading' else ''}\n" for s in STATES["S"])
        write(root, MATRIX, rows)
        write(root, f"{UI}/05-screens/home.md", "# home")
        write(root, f"{TOKENS}/primitive.tokens.json", json.dumps({"gray": {"0": {"$type": "color", "$value": "#ffffff"}, "9": {"$type": "color", "$value": {"colorSpace": "srgb", "components": [0.07, 0.07, 0.07]}}}}))
        write(root, f"{TOKENS}/semantic.light.tokens.json", json.dumps({"bg": {"$type": "color", "$value": "{gray.0}"}, "fg": {"$type": "color", "$value": "{gray.9}"}}))
        write(root, f"{TOKENS}/semantic.dark.tokens.json", json.dumps({"bg": {"$type": "color", "$value": "{gray.9}"}, "fg": {"$type": "color", "$value": "{gray.0}"}}))
        write(root, PAIRS, "foreground,background,min\nfg,bg,4.5\n")
        write(root, "src/app.css", ".a { color: var(--fg); }\n")
        write(root, "tests/home.spec.ts", "".join(f"test('home.{s}', ...)\n" for s in STATES["S"]))
        assert run(root, ["all"], "S", True, io.StringIO()) == 0, run(root, ["all"], "S", True)
        assert abs(ratio("#ffffff", "#000000") - 21) < 0.01
        # failures
        assert check_matrix(root, "M", False), "tier M needs more states"
        write(root, "src/bad.tsx", "const s = { color: '#ff0000', transition: 'all 1s' };\n.x { transition: all 1s }\n")
        assert len(check_tokens(root, "S", False)) == 2
        write(root, "src/bad.tsx", "const s = 1; // #fff ui-gate-allow\n")
        assert check_tokens(root, "S", False) == []
        write(root, "src/anim.css", "@keyframes spin {}\n")
        assert check_tokens(root, "S", True) and not check_tokens(root, "S", False)
        write(root, PAIRS, "foreground,background,min\nfg,fg,3\n")
        assert check_contrast(root, "S", False)
        write(root, f"{TOKENS}/semantic.dark.tokens.json", json.dumps({"bg": {"$type": "color", "$value": "{gray.7}"}}))
        assert any("only one of" in e for e in check_token_files(root)) and any("unresolved" in e for e in check_token_files(root))
        write(root, MATRIX, rows.replace("home,empty,shows it", "home,empty,") + "home,partial,N/A: one item only,\n")
        errs = check_matrix(root, "S", True)
        assert any("home.empty: blank" in e for e in errs) and not any("partial" in e for e in errs)
        write(root, MATRIX, rows.replace("thinking", "spinning"))
        assert any("living-mark" in e for e in check_matrix(root, "S", True))
        write(root, MATRIX, rows + "home,offline,banner,\n")
        assert check_coverage(root, "S", False) == ["cell home.offline: no test names it"]
    print("selftest pass")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("checks", nargs="*", help="matrix | tokens | contrast | coverage | all")
    ap.add_argument("--root", default=".")
    ap.add_argument("--scale", choices=["S", "M", "L"])
    ap.add_argument("--papyrus", action="store_true")
    ap.add_argument("--selftest", action="store_true")
    a = ap.parse_args()
    if a.selftest:
        selftest()
        return 0
    bad = [c for c in a.checks if c not in CHECKS and c != "all"]
    if not a.checks or bad:
        ap.error(f"name checks from: {', '.join(CHECKS)}, all" + (f" (unknown: {bad})" if bad else ""))
    return run(a.root, a.checks, a.scale, a.papyrus)


if __name__ == "__main__":
    sys.exit(main())
