# Real prompt-to-catalog clock (operator only)

Start this clock for each newly assigned exact source, immediately before sending its first named developer assignment. Never backfill it from a file creation date, native probe, handoff or retry. Existing assignments without a trusted original dispatch retain an unknown prompt time; elapsed lower bounds may be reported explicitly.

1. Obtain independent read-only official Git branch output (`git ls-remote <official> refs/heads/<branch>`) and save its exact single line in an operator-controlled file. The current local commit must exist.
2. Save the exact intended named assignment prompt to a temporary file. From the repository call:
   `node tools/civilization/catalog-prompt-timing.mjs begin LEDGER ID VERSION PROMPT_FILE BEFORE_COMMIT REMOTE_READBACK`
3. Send that exact prompt immediately via the authorized developer transport. Only after success call:
   `node tools/civilization/catalog-prompt-timing.mjs confirm LEDGER ID VERSION PROMPT_FILE DELIVERY_REF`
   Supply the actual transport message/correlation reference. The tool captures the before-send and observed-success UTC timestamps. It does not manufacture an exact platform message timestamp. If the first send fails, do not label an unsent intent as dispatch; preserve it and report unknown until a separately authenticated actual delivery can be reconciled.
4. When the owner independently verifies official branch publication and registry readback, save the fresh official branch output and immediately call:
   `node tools/civilization/catalog-prompt-timing.mjs published LEDGER ID VERSION CURRENT_COMMIT REMOTE_READBACK`
   The output checks the original exact source absent before, prior rows unchanged, one matching newly admitted row and actual official branch readback matching the current commit. The owner must procure the readback independently; this tool does not query a server, publish, or authorize admission. It records when publication was observed, not a guessed Git commit date.
5. The tool reports two elapsed milliseconds values from the captured immediately-before-dispatch and immediately-after-confirmation timestamps. If they differ materially, give this honest interval (or the actual separately verified platform dispatch timestamp). No reassignments or retries reset the immutable source directory. Keep the ledger outside Git, under owner custody. The prompt file is not copied into the ledger; only its SHA-256 and actual delivery reference are retained.

Ten minutes is a goal, not a rejection, cutoff or clock reset. Report elapsed alongside actual verified admission; no independent readback means no catalog count. This tool does not modify the production catalog or validate gameplay.
