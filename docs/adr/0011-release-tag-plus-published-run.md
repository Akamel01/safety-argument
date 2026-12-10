# What guests see is a release tag plus a published run; the snapshot is the contract

The argument (structure, text and defeaters) is released by git tag. Model results are published by run. The public snapshot is always built from the latest release tag plus the published run, and it is the only interface between the Python tooling, the API and the web viewer: one JSON document under a versioned JSON Schema. The owner API is versioned by path (`/v1`). Each published snapshot file is kept, so a rollback redeploys a stored file rather than recomputing it.

Why: it separates two kinds of change that happen at different speeds and by different routes. Argument edits go through git review; parameter changes happen live in the control panel. This gives the draft view a clean baseline: main is compared with the latest tag. A single contract stops the viewer and the API drifting apart.

Considered options: publishing straight from main (no change control), and storing the case in the database (it would then need a case editor, which is non-goal (a)).
