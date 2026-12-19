# Optional connected Town draft diagnostics

For an existing single-region production Town audit, add
`--capture-connected-town-draft=<existing-scratch-dir>/first.connected-draft.json`.
The CLI requires an explicit seed, region and generator and a limit of 1.
The named file holds the first complete connected **plan**, before stock
native validation. It records the exact source/pose, approaches and links,
read-only owner-slot before-image digest, and catalog digests available in
this run. It is not a stage, role, installed result, approval, or resume input.

If that same plan is refused by the actual CLI native verifier, a separate
`.refusal.json` suffix file binds the refusal to the plan's raw SHA-256 and
reports elapsed verifier time (excluding the initial diagnostic write).
Missing refusal file means no refusal was captured, not that the plan passed.
No extra terrain search is performed. Observation takes bounded synchronous
file I/O and can affect how much work fits inside an external wall-clock cap.

Files are create-only on a hard-link-capable filesystem (including local
NTFS), at most 1 MiB each. Missing directory, existing file, or unsupported
filesystem warns to stderr and does not alter the stock decision. Use a new
scratch path rather than removing or reusing a prior result. Without the
flag, no such files are read or written. The existing
`--capture-town-road` output is separate and unchanged.
