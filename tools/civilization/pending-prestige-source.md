# Prepare a pending original before a road job

Run from the repository root with a clean production-pinned Builder checkout. This reads one to six original IDs. It needs no site or save.

```powershell
node tools/civilization/prestige-qualification-flow.mjs --prepare-pending $env:BUILDER pending.json r1:stable:mountain:large:001 r1:lighthouse:temperate:small:003
```

Use a fresh output name. Check each record's state. A refusal exits nonzero after writing the report. Only a derived record with a road receiver includes a candidate. Copy its **candidate** object into the existing qualification work file's candidates list and set the work file's builder to the pinned checkout. Keep the authentic road descriptor, bounds, archive, predecessor and paving hashes. No report, supplied class list or serialized placement is accepted as a grant.

```powershell
node tools/civilization/prestige-qualification-flow.mjs work.json check.json --validate-only
node --test tests/prestige-pending-source.test.mjs
```

The existing read-only screen still requires independent road evidence. It rederives the pending source, enforces the exact version and contract, and keeps every retained or admitted identity with stock. The source view is private to one requested class. A repeated non-house type or exhausted ordinary roster stops before terrain. No changes to the public catalog, production role selection, material budgets, authority or publisher.

## Bind the source before launch

For a pending original with one exact contract, **writerSource** gives the frozen ID, version, biome, source path and blob, and the exact placement object. A **source-bound-only** module has no screen or install grant. Module entrances retain their authored widths in **openings**. Verify the physical access separately. Other receivers without a unique binding keep their existing flow.

Check the actual pinned placement and paving file against one original before spending a browser run. JSON and gzip archives are supported. Use the SHA-256 of the file as received.

```powershell
node tools/civilization/prestige-qualification-flow.mjs --prepare-pending $env:BUILDER check.json $id --pair $file $sha256
node tools/civilization/prepare-prefab-review-packet.mjs manifest.json "--bind-pending=$env:BUILDER"
```

**pairCheck** rejects a missing original, changed version, invalid predecessor or mismatched typed plan. A reviewed extension cannot use the predecessor's cohort. The normal passive trial checks its native pair automatically before starting the browser. **cohort-match-only** does not establish selection, placement authority or service eligibility. Have the receiving owner verify the actual writer and expected scope.

For a new pending-only batch of up to six, omit the placement from the prefab manifest and the reviewed entry. Start with the unchanged catalog returned by `openOriginalServiceProduction`. The guarded writer builds bounded geometry records and payloads on a copy after receipt verification. A conflicting or already prepared source must stay on its existing path. With the same pinned Builder, pass **pendingBuilder** to both `preparePrefabReviewPacket` and `writeQualifiedOriginalServiceProduction` from the game root. Both reopen the source. If supplied, a placement must have the identical JSON digest. Keep the pinned payload, role, dependency closure and actual seven assertions, including renderer scope. The guarded writer still requires the owner's independently opened prefab and site receipts, expected scopes, current catalog baseline and any necessary receiving data. No source report can replace those inputs. Existing admitted or historical controls use the original path without this option.

## Self-service Village temples

The r2 temples use the same entrance receiver as the r2 theaters, so `--pending-theater` plans both. A temple in `villageTempleServices` has one authored altar room, one authored standing target in it and no authored job. The player reads and joins at that altar alone. Nothing here adds a worker, a site or a catalog row.

```powershell
node tools/civilization/prepare-initial-prestige.mjs REQUEST.json REQUEST_SHA256 NEW_PLAN_DIR --pending-theater $env:BUILDER
# In a separate detached copy only. This lays pending rows over that copy and reseals it.
node tools/civilization/prepare-general-store-candidate.mjs $env:BUILDER NEW_OUTPUT PLAN_DIR/summary.json
node tests/civ-village-temple-browser.mjs MANIFEST_SHA256 PLAN_DIR NEW_OUTPUT
node tools/civilization/reviewed-village-temple.mjs EVIDENCE_DIR
```

`PLAN_DIR` also needs the bound `request.json`. The last command re-checks a finished visit from its files alone. A temple still needs two visits on different worlds and the owner review.

## Reading the report

* An optional **entranceClearance** records the verified temple threshold and side lane X coordinates in local blocks at turn zero. Its `site` is always `null`. It leaves refusals intact and supplies no exterior footing, placement or gameplay evidence.
* **eligibleClasses** uses the stock size weights, as in Builder handoff reconciliation. **ordinaryClasses** further applies the active production generator's biome and class support. An empty list rules out fresh ordinary generation. An archived exact site has its own requirements.
* **frozen-fixture** binds the original native fixture and evidence hash. **standard-intrinsic-constructor** derives the standard single north Hearth placement using the existing turn-zero intrinsic recipe when there is no fixture. Neither basis proves a current prefab receipt. Source checks do not measure roof or renderer fit.
* Explicit external door families resolve through their pinned producer, exact overlay digest and count. The loader handles woodland/highland services and regional lighthouses. Unsupported producers, nonstandard entrances and unresolved physical variants stay pending. No visual default is selected.
* The tests require BUILDER. The controls exercise the byte-pinned Highfetter Town row and the archived Celandine-compatible Temperate Village's full roster. No movement, Save, worker or offline claims follow from these checks.
