# Small Temperate healer canary on official dev 0fc14153 (catalog 280)

Series: village-healer-canary-0fc14153.mbox, two commits on 0fc14153b882589c5201cd667400a1830e0673d3
(26 files, +2852/-17). Apply with `git am --keep-cr` (two files are CRLF; without --keep-cr git am refuses
ordinary-desert-village.mjs, which is also why the earlier c16a1770 patch may not have applied for Root).
Commit 1 is the Village healer patch rebased (the prepublish conflict with the integrated Rimecroft line is resolved,
both checks kept). Commit 2 is this canary. Detached only: no catalog write, no publication, no shared edit.

## Result
Two genuine native Village placement+paving pairs in two worlds, plus two spares, all made by stock code and all passing
the full healer intake. Candidate configuration pinned. The installed run did NOT happen here.

ONE BLOCKER for the installed run here: this workspace has no Chromium. Playwright 1.63 is installed, but
PLAYWRIGHT_BROWSERS_PATH (/opt/pw-browsers) does not exist and no chrome/chromium binary is on the machine. I did not
download one. Root's normal Chromium is all the run needs, after the owner's candidate Village row (below).

## Exact source and contract
- r4:healers-house:temperate:small:01 @ 6772f4f2c0dfe51362bff7f3b805534cdc89488e838d57b411ebbfb780b471db
  Builder adcdef73, src/building-pool/roadmap-4b/m1-exemplars.mjs, blob d6b64c19f2a76099fbeb80954e644d57d09d076b.
- Placement contract 1356f5be7a06345897376434cabfa0685b9d032a345bb7f34712aca61d3440d2, turn 0: the stock Garden-Court recipe
  (prepareOriginalInstitution + createPlacementContract orientations [0]). The same recipe on Garden-Court gives its admitted
  pin 89127a62... exactly. Now pinned in ordinaryVillageHealerSources.

## Sites (stock institution probe, Village mode; stock discovery, untouched ground, five-cell stock road)
| | Village | Origin | Pair SHA-256 | Placement | Paved stage |
|---|---|---|---|---|---|
| 1 | seed 1518278573, region [-3,4] | [-1940,7,3507] | d3d9a5bb46888527df5e6712bccbf12881f09d0e7f9b3c28e21e03ac9b2ab817 | 4120e1fc... | 314aa967... |
| 2 | seed 1417612859, region [-4,-1] | [-2599,8,-411] | 5aedc7445d069faecf7c4c1ae12cd1bdcaec55d78c381958450b1f52baa8c6db | e345b30c... | 8b8fec1b... |
| spare | seed 2131249359, region [-4,3] | [-2753,8,2629] | 31cb01e31b0f69e32284b3faa679f034ec20096d5271541585fcdb9ce3ca15f0 | 57cb2c99... | b994c860... |
| spare | seed -1828312652, region [3,-2] | [2710,8,-1151] | 767268c9ef688bcd5ebdbf63a893f4403a389848f97ca800b2ae414d4797910b | 6613cdf9... | 5327d715... |
Regions come from the checked-in pristine Temperate Village requests (alderglass, rainwold, thimbleglass); each world is
regenerated fresh by the probe. Every pair passes receiveVillageHealerSite: stock discovery finds the Village, only this house,
untouched ground, all columns inside the Village and Temperate, real paving, the derived healer route intact through the stock
workplace inspector, and a player walk road -> front door -> patient cell and back (23 steps). Interiors: all four rooms reached
both ways; fixtures at the authored cells. Files: docs/developer-checkpoints/evidence/2026-12-23/village-healer-small-01/
(*.pair.json.gz, *.probe.json, typed-inputs.json sha256 2b0d56ad887cc9fc6b6a84dea7d8f94fd4741421b804887498cbb92883b68cc2).

## What commit 2 adds
- audit-original-city-service-terrain.mjs: --village-institution-probe, the Garden-Court --town-institution-probe on a Village
  (one exact r4 id, small sizes allowed by the stock class rule). Town behavior unchanged.
- pack-village-healer-pair.mjs: probe output -> pinned pair bytes (scope in front, as the Garden-Court pairs), authenticated before writing.
- village-healer-typed-inputs.mjs: rederives the entry from the pinned Builder (refuses if the registry pin differs from the stock
  recipe) and writes both unsigned site scopes. Null values wait for the installed runs.
- Offline: src/civilization/ordinary-village-healer.mjs added to sw-m5.js SOURCE_ASSETS and the index.html import map, manifest
  rebuilt (the stock check refused the earlier patch: "Missing offline runtime module"). Without this the cold reopen would fail.
  The import map line uses the current release string; restamp with the release as usual.
- reviewed-village-healer-job.mjs accepts the Garden-Court typed receipt shape (authored role = the original itself; each site's
  gameplay = settingsSave = offlineRecovery = its own treatment report), besides the prestige shape. Both stay strict.

## Checks that ran (test-run.txt)
- tests/ordinary-village-healer.test.mjs 6/6 (new: both committed pairs authenticate from bytes and equal the typed inputs;
  the entry carries the pinned contract), tests/civ-healer-station.test.mjs 5/5, tests/ci/nonblock-cache-manifest.test.mjs 2/2.
- Related total 63: 56 pass, 4 skipped, 3 fail; the same 3 fail on clean 0fc14153 (Garden-Court test still expects no admission).
- Treatment runner --preflight on this stage (manifest 4dc14e62f3174923cfada4446f8f07cab9659fb2480729834b5e016b94aa1efb), both sites:
  manifest pin, pair authentication, staged healer module and staged source pin all pass; it stops exactly at
  "Blocked: this build's own catalog does not approve this healers-house for Villages under its pinned contract"
  (preflight-site2.txt). That row is the owner's candidate step, as for Garden-Court.
- Not run: the browser treatment, Save, offline recovery and worker shift; prepublish or the owner writer end to end.
- Additional source variants: not identified, because the canary is not verified yet (your condition).

## Exact commands (repo = 0fc14153 + series; BUILDER = clean Builder adcdef73)
    git am --keep-cr village-healer-canary-0fc14153.mbox
    node --test tests/ordinary-village-healer.test.mjs tests/civ-healer-station.test.mjs tests/ci/nonblock-cache-manifest.test.mjs
    # optional rebuild of a pair (site 1; site 2: 1417612859 -4,-1):
    node tools/civilization/audit-original-city-service-terrain.mjs $BUILDER NEW 1518278573 mythwrought-world-ascension-v120 -3,4 r4:healers-house:temperate:small:01 --village-institution-probe --turn=0 --terrain-reach=192
    node tools/civilization/pack-village-healer-pair.mjs NEW.r4-healers-house-temperate-small-01.institution.json NEW_PAIR.json
    # owner: stage a candidate-only Village row from typed-inputs.json "entry" (contract 1356f5be..., classes [village]), then
    node scripts/ci/build-stage-cache-manifest.mjs ; MANIFEST=sha256(nonblock-stage-assets.json)
    E=docs/developer-checkpoints/evidence/2026-12-23/village-healer-small-01
    CHROMIUM_EXECUTABLE_PATH=... node tests/civ-village-healer-treatment-browser.mjs STAGE $MANIFEST $E/s1518-m3p4.pair.json.gz d3d9a5bb46888527df5e6712bccbf12881f09d0e7f9b3c28e21e03ac9b2ab817 OUT1 --preflight
    CHROMIUM_EXECUTABLE_PATH=... node tests/civ-village-healer-treatment-browser.mjs STAGE $MANIFEST $E/s1518-m3p4.pair.json.gz d3d9a5bb46888527df5e6712bccbf12881f09d0e7f9b3c28e21e03ac9b2ab817 OUT1
    CHROMIUM_EXECUTABLE_PATH=... node tests/civ-village-healer-treatment-browser.mjs STAGE $MANIFEST $E/s1417-m4m1.pair.json.gz 5aedc7445d069faecf7c4c1ae12cd1bdcaec55d78c381958450b1f52baa8c6db OUT2
    # fill typed-inputs: runtimeDependenciesSha256 = MANIFEST; gameplay = settingsSave = offlineRecovery = sha256(OUTn/report.json);
    # artifacts: pair bytes (gunzipped), report.json, journal.json, the original bytes (6772f4f2...). Then the owner writer runs
    # verifyReviewedVillageHealer for the healer role before writing.
The run shows the healer's shift (walk to treatment, staff treatment, back to waiting), a stock goblin wound, no treatment one
cell away, one heal to full via "Ask Village Healer for aid", "already full", Settings Save, and a separate offline browser
with the origin stopped recovering the same journal and workday.
