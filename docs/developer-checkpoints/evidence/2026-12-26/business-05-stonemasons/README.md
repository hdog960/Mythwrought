# Business Lane 05 • Stonemasons and armorers • #587

For Dot, sole publisher. Based on detached development `70ad9e007c64708fcba796ce081d623c9cd8d0a4`, Builder `adcdef7351e4c18a0129c50624cad4f7889e828b`. The 1,515 Alpha IDs and 587 admissions are pinned in `checks/reconciliation.json`. Hunter's 158/928 pool snapshot remains unchanged.

## Review decision

**30 previously demonstrated Town stonemasons survive the current compatibility checks.** Their IDs, producer aliases and source versions have no matching admissions or matches in the 558 screened receipt, job-proof and job-ready-handoff JSON files on this head. Each source has one ordinary native site with a real prior installed run. Seven distinct town identities were reused across isolated saves. No new installed workday, two-site qualification, publication, queue change or ownership transfer is claimed.

**30 armorers remain held.** The two smallest small plate-shaping sources with direct producer IDs, full floors and matching authored fixtures are queued pending Hunter's output decision. They are Desert Small 2 and Enchanted Forest Small 2. The exact IDs, versions, footprint contract digests and fixture coordinates appear first in `checks/reconciliation.json`. Neither receives functional credit. The current source inspection in `armorer/decision.json` groups all 30 by authored requirement. Stone Grit, Flint Flake and Fiber Mat remain material options for review. The existing handcraft and commerce catalogs provide no approved armorer mapping or fitting/repair service.

## Evidence

- `receipts.tsv` lists all 30 source and producer IDs, versions, contract, worker, placement, station, trade account and proof hashes. `checks/exact.json` adds full routes, fixtures, historical stock movements, source paths, Git blobs and screenshot pins.
- Each installed workday delivery consumed one Flint Shard and produced three Stone Grit. The original jobs recorded 31 deliveries and 93 pieces. The player bought one at 120 and sold it back at 80 per job. Final wallets held 960. The saved merchants retained three pieces each, except Desert Small 1 with six after two deliveries.
- The historical proofs cover Settings Save and a separate cold launch with the origin stopped. Mountain Large 4 retained the initial custody refusal. The separate reinstallation restored the exact saved storage and passed custody checks without another workday. Both reports and the storage export are preserved.
- `receipts/docs/...` holds original unmodified JSON, including installed manifests, placements, road pairs, reports, cold audits, schedules and ledgers. Seven independent evidence ZIPs add the original 181 screenshots, runners and historical verifier sources. `checks/evidence-archives.json` maps their sizes, IDs and hashes.
- `checks/pre-split-verification.log` records earlier read-only historical and #586 reader checks against each original verifier result. The final isolated #587 patch passed 57 tests with zero skips. The unsealed checkout and disposable candidate catalog have different manifests in `checks/cache.log` and `checks/stage.log`. Neither replaces an installed manifest.
- The disposable stock writer reopened all 30 exact original payloads and preserved the 587 pre-existing admission records. `tools/open-saved.mjs` remounted the archived native pair, restored the exact worker, position, cycles, original account and inventory ledger with the production readers and an isolated in-memory journal backend. Each venue attached with its road and refused an empty road. No clock advances or trades were generated. See `checks/restored.jsonl`.
- The stock Git receipt reader and pool projection accepted 30 of 30 and rejected a wrong pair hash in a separate proof-only repository. The in-memory queue tests receipt compatibility only. Dot retains actual intake, assignment and publication authority.

## Repeat without playing a workday

Use Node 24, Python 3, Git and Bash. Keep KIT outside a fresh detached checkout at the pin above. Set BUILDER to the absolute frozen Builder path. Use a new absolute directory for STAGE. The patch omits generated release assets, admissions and official queue files. The normal cache build regenerates derived files locally. No release identity is allocated here.

```bash
(cd "$KIT" && sha256sum -c SHA256SUMS)
python3 "$KIT/tools/verify.py"
git apply --check "$KIT/lane05-masons.patch"
git apply --whitespace=error "$KIT/lane05-masons.patch"
node scripts/ci/build-stage-cache-manifest.mjs
node scripts/ci/build-stage-cache-manifest.mjs --check
bash "$KIT/tools/tests.sh" "$BUILDER"
node "$KIT/tools/compare.mjs" "$BUILDER"
node "$KIT/armorer/inspect.mjs" . "$BUILDER"
mapfile -t sources < <(find "$KIT/receipts/docs" -name native-report.json | LC_ALL=C sort)
bash "$KIT/tools/build.sh" "$STAGE" "$BUILDER" "${sources[@]}"
node "$KIT/tools/open-saved.mjs" "$STAGE" "${sources[@]}"
```

The private build is for compatibility checks only. The private writer uses temporary input references, which carry no functional or visual authority. For a receipt-only projection, copy the extracted `receipts/docs` into a new empty directory as `docs` and run `bash "$KIT/tools/project.sh" "$KIT" "$PWD" "$NEW_DIRECTORY"`. The script initializes a separate proof-only Git repository with no remotes. The temporary commit ID varies. For screenshot and runner byte checks, extract all seven evidence ZIPs to a different common directory and run `python3 "$KIT/tools/verify.py" "$EVIDENCE_ROOT"`.

The former workshop and butcher handoff is separate. Its preserved original four-source patch and the Lane 05 patch were checked in both application orders. No former-lane changes are inside this product patch.
