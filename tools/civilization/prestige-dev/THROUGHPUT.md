# Prestige candidate throughput tools

Run these tools from the canonical development checkout. They do not place an
original in a real world, sign a receipt, or write the production catalog.

- **Screen a cohort:** `node tools/civilization/prestige-batch-dry-run.mjs CANDIDATES.json JOURNAL.jsonl REPORT.json`.
  Input is `{"candidates":[...]}` with each original's `canonicalId`, `sourceVersion`,
  optional numeric `priority` (lower runs first), ranked `poses`, and optional
  `intrinsic: {report, sha256}` pinned to the raw JSON or gzip bytes. Without
  a site harness this is advisory triage only. With `--site-harness=MODULE`,
  use trusted test code with a version and `preflight(candidate, pose)`;
  include each external fixture in repeated `--site-input=FILE` arguments.
  Each independent worker uses its own scratch worlds, output and journal.
  Resume only the same candidate/fixture scope. Changed catalog, tracked
  source tree, runner, runtime or declared fixture bytes are not reused.
  Site preflight does not verify installed gameplay, normal Save or cold reopen.
- **Check exact intrinsic reuse:** qualify once on the receiving runtime;
  native reports now include qualifier and runtime provenance. Pass the caller-pinned
  report to `node tools/civilization/prefab-intrinsic-reuse.mjs BUILDER REPORT --pin=SHA256 --source=ID --source-version=SHA256 --contract=PLACEMENT.json --turns=N`,
  with `--mode=MODE` and `--compact-pack1` when applicable. An exact `reuse`
  verdict skips only another intrinsic run. A `fresh` verdict means qualify
  the changed or unverified part. Older reports without full provenance can
  help triage, but cannot pass this exact reuse command. Proof from a different
  foundation, site, or world is not carried forward.

Checked on the Dec 18 receiving base: the stock catalog and seven archived
originals screened in 12 work units; the unchanged resume ran zero units.
That smoke test supplied no site harness and made no admissions.
- **Screen retained roads:** add `--screen-only --site-harness=tools/civilization/prestige-archived-road-screen.mjs`
  to the batch CLI. Each pose is an envelope with `archive` (gzip JSON),
  `archiveSha256`, `expectedPlacementSha256`, `expectedPavingSha256`,
  `site` (id, seed, generator, biome, classification, exact center), `near`
  (x,z), and optional stock ranker `bounds`. Keep candidate `biome`,
  `classes`, and pinned intrinsic evidence. The stock harness reads its
  pinned on-disk catalog; for an unlisted original, use the factory with an
  owner-pinned scratch catalog and declare all extra assets via `--site-input`.
  The mode preserves each advisory outcome and never hands off a claim.
  A Manual1/4 glass screen needs a separately authenticated pose and receiving
  overlay; a road/footing advisory alone does not supply either.

## Optional same-site compatibility before browser

When a candidate lot has a known incumbent (including a building cataloged
after this lot's native proof), compare the independently pinned native pairs
before spending browser time. Do not scan unrelated sites or demand a second
report solely to run this optional check.

    node tools/civilization/check-candidate-site-compatibility.mjs BUILDER SPEC.json

The spec has `candidate` and `incumbent` objects, each with `pairPath`,
`pairSha256`, `canonicalId`, and optional `reportPath`/`reportSha256`.
An exact detached successor can supply `detachedSourcePath` only when its raw
digest equals the native stage source version. Keep private artifacts local.

For the stock initial-road browser launcher, append to the end of the existing
arguments (after any source mode arguments):

    --site-compatibility BUILDER SPEC.json SPEC_SHA256

Supply the spec digest from the reviewed local handoff. This opt-in performs
the check against the exact launcher pair/source/site before opening a browser
or writing output. It logs one diagnostic: stop-before-browser on actual
authenticated source conflict, continue-diagnostic-only on disjoint
observed geometry without contact and complete route observations, or review
on missing/incomplete/foreign evidence, shared road, or column contact.
Review does not change the existing launcher rules. No new evidence is
mandatory, and disjoint evidence is not approval, current selection, retained
owner parity, or installed qualification. Reuse the usual owner and save/cold
checks; do not manufacture missing evidence.
