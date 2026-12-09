"""File tasks.md tickets as GitHub issues. Usage: python3 -I scripts/file_tickets.py [--dry] [--feature specs/001-av-safety-case]
Idempotent: skips a ticket whose title already exists. Writes the ticket->issue map to <feature>/issues.json."""
import json, re, subprocess, sys, pathlib
feat = pathlib.Path(sys.argv[sys.argv.index("--feature") + 1] if "--feature" in sys.argv else "specs/001-av-safety-case")
dry = "--dry" in sys.argv
text = (feat / "tasks.md").read_text()
blocks = re.split(r"^### Ticket (\d+): (.+)$", text, flags=re.M)
tickets = []
for i in range(1, len(blocks), 3):
    num, title, body = blocks[i], blocks[i + 1].strip(), blocks[i + 2]
    body = re.split(r"^## ", body, flags=re.M)[0].strip()
    meta = re.search(r"\*\*Risk tier:\*\* (T\d).*?\*\*Release:\*\* (R\d)", body)
    tickets.append((num, title, body, meta.group(1) if meta else "T1", meta.group(2) if meta else "R1"))
def gh(*a):
    return subprocess.run(["gh", *a], check=True, capture_output=True, text=True).stdout.strip()
existing = {} if dry else {i["title"]: i["number"] for i in json.loads(gh("issue", "list", "--state", "all", "--limit", "500", "--json", "title,number"))}
for lab, col in [("risk:T1", "c2e0c6"), ("risk:T2", "d93f0b"), ("release:R1", "0e8a16"), ("release:R2", "1d76db"), ("spec:001", "5319e7")]:
    if not dry: subprocess.run(["gh", "label", "create", lab, "--color", col, "--force"], capture_output=True)
out = {}
for num, title, body, risk, rel in tickets:
    t = f"[001-{num}] {title}"
    human = "operator" in title.lower() or "cross-job" in title.lower()
    labels = ["spec:001", f"risk:{risk}", f"release:{rel}", "ready-for-human" if human else "ready-for-agent"]
    full = f"Spec: `{feat}/spec.md` · Tasks: `{feat}/tasks.md` (Ticket {num}) · Constitution: `.specify/memory/constitution.md`\n\n{body}\n\nBuild rules: red-first; one worktree and PR per ticket; `scripts/gate.sh` must pass; no new animations, libraries or token edits unless this ticket says so."
    if dry: print(t, labels); continue
    if t in existing: out[num] = existing[t]; continue
    url = gh("issue", "create", "--title", t, "--body", full, *sum([["--label", l] for l in labels], []))
    out[num] = int(url.rsplit("/", 1)[1])
(feat / "issues.json").write_text(json.dumps(out, indent=1)) if not dry else None
print(len(tickets), "tickets", "" if dry else json.dumps(out))
