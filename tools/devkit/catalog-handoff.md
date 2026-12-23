# Exact catalog handoff
The current prefab reviewer checks its actual local dependency files against the Git index before constructing any receipt pins. If a file differs by CRLF, use an isolated detached checkout with repository-local core.autocrlf=false; do not refresh an owner evidence pin from the Windows working file. The check never changes or normalizes files.

The production writer and owner approval are unchanged. After the owner writes and prepares a development commit, verify the exact candidate with:
  node tools/devkit/catalog-handoff.mjs release PRIOR_COMMIT --commit=CANDIDATE_COMMIT

For a release intentionally retaining the entire catalog, add --unchanged-catalog. To verify a staged candidate before making its commit, omit --commit; the current HEAD must then be the exact prior commit. Audit reads checkout files once, verifies against Git index/commit and approved manifest digests, and requires exact prior rows in their original order. It checks actual bounded payload and registry byte pins, not gameplay qualification.

For catalog packaging:
  node tools/devkit/materialize-stage.mjs NEW_DIR --source-ref=CANDIDATE_COMMIT --catalog-base=PRIOR_COMMIT
Optionally append --reuse=IMMUTABLE_PRIOR_STAGE. The exact Git audit happens before any output directory is written. Checked asset bytes are then copied with their same immutable manifest pins without one Git process per file. Non-catalog and legacy callers keep existing behavior.

Only include factual observed UTC clocks supplied by the worker or owner: --prompt-utc, --proof-complete-utc, --writer-accepted-utc, --remote-verified-utc and --remote-commit. Remote evidence must name the exact candidate commit; the tool records that observation but does not contact or verify the remote. The local admission clock comes from the actual commit when available; unknown phases and unknown prompt-to-admission durations remain null. Clock output is private operational data, never a receipt or publication assertion.
