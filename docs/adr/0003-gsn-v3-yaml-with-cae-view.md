# GSN v3 in gsn2x-compatible YAML, with a CAE view

The case source is one YAML file that follows the GSN Community Standard v3 (SCSC-141C) and the YAML conventions of gsn2x (MIT). Defeaters use the GSN v3 dialectic extension. A JSON Schema of our own and our own well-formedness checks validate the file. gsn2x also runs as a second, independent conformance check. The web viewer renders the argument both as GSN and as a CAE view, with each strategy tagged by its CAE block type.

Why: following a published standard and an existing tool's format lets any reviewer check conformance, which a home-made notation cannot offer. Interviewers ask about both GSN and CAE.

Considered options: free-form YAML was rejected because it cannot be checked against the standard. A SACM export and GSN modules are deferred (non-goal).
