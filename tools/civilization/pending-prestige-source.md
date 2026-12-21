# Prepare a pending original before a road job

Run from the repository root with a clean production-pinned Builder checkout. This reads one to six original IDs. It needs no site or save.

```powershell
node tools/civilization/prestige-qualification-flow.mjs --prepare-pending $env:BUILDER pending.json r1:stable:mountain:large:001 r1:lighthouse:temperate:small:003
```

Use a fresh output name. Check each record's state. A refusal exits nonzero after writing the report. Only a derived record includes a candidate. Copy its **candidate** object into the existing qualification work file's candidates list and set the work file's builder to the pinned checkout. Keep the authentic road descriptor, bounds, archive, predecessor and paving hashes. No report, supplied class list or serialized placement is accepted as a grant.

```powershell
node tools/civilization/prestige-qualification-flow.mjs work.json check.json --validate-only
node --test tests/prestige-pending-source.test.mjs
```

The existing read-only screen still requires independent road evidence. It rederives the pending source, enforces the exact version and contract, and keeps every retained or admitted identity with stock. The source view is private to one requested class. A repeated non-house type or exhausted ordinary roster stops before terrain. No changes to the public catalog, production role selection, material budgets, authority or publisher.

* An optional **entranceClearance** records the verified temple threshold and side lane X coordinates in local blocks at turn zero. Its `site` is always `null`. It leaves refusals intact and supplies no exterior footing, placement or gameplay evidence.
* **eligibleClasses** uses the stock size weights, as in Builder handoff reconciliation. **ordinaryClasses** further applies the active production generator's biome and class support. An empty list rules out fresh ordinary generation. An archived exact site has its own requirements.
* **frozen-fixture** binds the original native fixture and evidence hash. **standard-intrinsic-constructor** derives the standard single north Hearth placement using the existing turn-zero intrinsic recipe when there is no fixture. Neither basis proves a current prefab receipt. Source checks do not measure roof or renderer fit.
* Explicit external door families resolve through their pinned producer, exact overlay digest and count. The loader handles woodland/highland services and regional lighthouses. Unsupported producers, nonstandard entrances and unresolved physical variants stay pending. No visual default is selected.
* The tests require BUILDER. The controls exercise the byte-pinned Highfetter Town row and the archived Celandine-compatible Temperate Village's full roster. No movement, Save, worker or offline claims follow from these checks.
