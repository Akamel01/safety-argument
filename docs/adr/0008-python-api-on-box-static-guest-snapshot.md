# Model runs on a Python API on the box; guests read a static snapshot

A small FastAPI service on the box, behind Cloudflare, runs the hierarchical model on demand for the owner. It stores each run (parameters, results, code version, timestamp) in SQLite and marks one run as published. Guests never call it: the public site reads a static JSON snapshot of the published run. The public site therefore keeps working when the box is down.

Why: the statistics stay in Python, where the owner reviews them line by line, and guest traffic never reaches the box, which also hosts Librarian production.

Considered options: a precomputed parameter grid with no backend (rejected because the owner could not try arbitrary values), and in-browser compute through a JavaScript port or Pyodide (rejected because the reviewed code would differ or the page would be heavy).
