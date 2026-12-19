# Private Mosswick v1249 installed fixture

Candidate release `20261214-mosswick-ordinary-rc1` was generated from canonical checkpoint `72c142de` and the three verified native Mosswick commits, followed by the activation metadata correction. The private loopback run reserved port 49218 and a new disposable profile for seed `17666723` and generator `mythwrought-world-ascension-v120`. The production branch retains its independent version and deployment approval.

`node scripts/ci/build-stage-cache-manifest.mjs --check` verified 1,484 assets. `node tools/devkit/materialize-stage.mjs NEW_STAGE` verified 1,483 physical files and wrote the matching network recovery page and module. The manifest SHA-256 is `f1d7de5c5644b2a595db184b69223670071d73d3a5cb68c01e863fe276297698`. The loopback worker, shell, construction owner and recovery files matched those bytes. Recovery HTML SHA-256 is `3d2faf9f41d0e71c058303c0d4ebf9642117dae96eca0b2e8dbfe7d7ac25264e` and the JavaScript module is `c0b96849cb236f01f3a6ae5ecee7ec30373b67f949be6d48502f8caa5441c63d`.

From the checkout that contains those verified release files, start the static preview with the materialized directory as its working directory. Use the shared Playwright dependency location and Chromium executable. From the checkout, use one assigned lane for both commands with the same new profile and untouched origin. The output directory must already exist.

```powershell
$fixture = 'docs/developer-checkpoints/evidence/2026-12-14/ordinary-eastern-forest-v1246-stock-entry'
$run = 'FRESH_EXISTING_OUTPUT_DIRECTORY'
node --input-type=module -e "import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {join} from 'node:path';const [fixture,run]=process.argv.slice(1);for(const [source,out] of [['../ordinary-mosswick-v1249-native-draft.json.gz','draft.json'],['native-journey-activation-input.json.gz','journey.json']])writeFileSync(join(run,out),gunzipSync(readFileSync(join(fixture,source))),{flag:'wx'});" $fixture $run
$env:VEILREACH_ORIGIN = 'http://127.0.0.1:49218/'
$env:CIV_ORDINARY_CHROMIUM_PROFILE = Join-Path $run 'p'
$env:CIV_ORDINARY_REPLAY_RANDOM_DRAW = '17666723'
$env:CIV_ORDINARY_RANDOM_REPORT = Join-Path $run 'creation.json'
$env:CIV_ORDINARY_REGIONAL_REPORT = Join-Path $run 'first-installed-journey.json'
node tests/civ-ordinary-random-world-browser.mjs
if ($LASTEXITCODE -eq 0) {
  node tests/civ-ordinary-regional-village-browser.mjs $env:CIV_ORDINARY_RANDOM_REPORT (Join-Path $run 'draft.json') (Join-Path $run 'journey.json')
}
```

The two browser runners check a genuine controlled random draw, ordinary generated placement, exact rooms and road receipts, staffed fiber and bathing services, an original stable visit and cold recovery. Physical iPhone and owned-animal livestock remain independent acceptance gates.


[The first installed creation](../ordinary-mosswick-v1249-stock-creation.json) passed through the normal offline chooser in 35.519 seconds. It used one controlled draw, selected the genuine v120 Survival world, observed no initial village, trade or citizens, and verified the durable write lease and original grounded spawn `[0.5,5,0.5]`. Its raw SHA-256 is `bea8d1c697ec86437b15bb727b6836f39170f6d846dba8328851f9f93a4ff478`. The journey cold-resumed at the same original spawn. Its separate result records the construction and service gates.

The strict Forest acceptance also needs the separate owned-animal proof. Run `tests/civ-original-regional-stable-browser.mjs --prepare` with `CIV_STABLE_STAGE` set to `wide-native-stage-pair.json.gz` and `CIV_STABLE_REPORT` set to a new file. The scoped preparation identified the original turn-zero stable at `[-277,9,-355]` and 218 approach candidates on its authored roof. It preserves the exact placement and paving hashes. Run the same original fixture without `--prepare` in the same compatible immutable release and a separate assigned Chromium lane for the ownership and disconnected recovery checks.
- Stable native preparation SHA-256 `497e594cfd9bf6564141a2224b660d985f5ab6fe44c8ed01ba629b3f2fb0f3e5`.


The first full installed v1249 journey passed. The authentic Survival world generated Mosswick independently on the natural approach. Ten original citizens appeared, with the exact eight lots, placement hash and road hash from the native result. The physical stock walk passed 112 discovery stops, 91 barn stops, 89 bathing-court stops and 253 shelter stops. The original grounded Fernhook worker supplied one plant-fiber lot. The confirmed price was 120 coins and the resulting wallet balance was 880. The original grounded Moonfern attendant and map landmark passed their service check. Fernshade retained all 80 original shelter columns. A disconnected reopen matched both world receipts, the fiber ledger, the citizen roster and the bath discovery. The runner recorded zero browser errors.

The original result archive SHA-256 is `1d6af706b56aa717d65e589f6369b67129327ffd52370ae778417937d50f363b`. This installed result covers the natural settlement and full grounded service journey. The separately prepared ownership test exercises the exact same original shelter and world receipts in its own disposable context. [Installed ordinary journey](../ordinary-mosswick-v1249-stock-installed.json.gz)


The separate installed Fernshade ownership gate passed on its first attempt, with zero refused stances or browser errors. The test used the exact original stable, scope, and placement and paving pair in its own isolated Chromium context. It retained cow `mob-ainqb-1` across the disconnected cold reopen and refused the untamed control. The original stock journey profile remained untouched during this fixture. [Owned-animal cold result](../ordinary-mosswick-v1249-stable-owned-cold.json)

The first strict compiler attempt held the candidate because the independently tracked wider diagnostic report carries a diagnostic scope marker. That report and its stage archive remain preserved. The native production cohort now comes from the genuine owner-ready capture. Its exact independent cold readback checks the eight authored beds, routes, services, plots, catalog pins, and verified placement and road pair without repeating the long world search. The actual stock journey matched the same original eight poses and pair. The unchanged strict compiler accepted the candidate. Its isolated run used the preserved index with 14 Villages, 3 Towns and 1 City. The candidate produces 15 Villages, 3 Towns, 1 City, seven biome/class combinations and eleven independent seeds on that prior index. Canonical admission remains with the active owner. [Strict candidate](../ordinary-mosswick-v1249-acceptance-candidate.json) · [Isolated result](../ordinary-mosswick-v1249-isolated-strict-audit.json)

```sh
node tools/civilization/audit-ordinary-production-entry.mjs --cold-cohort docs/developer-checkpoints/evidence/2026-12-14/ordinary-eastern-forest-v1246-stock-entry/owner-ready-report.json.gz 27b12a2fe4a2ce3274dcf377dd034c0574c273caff3425fd50514cb9bc6533fb docs/developer-checkpoints/evidence/2026-12-14/ordinary-eastern-forest-v1246-stock-entry/wide-native-stage-pair.json.gz NEW_NATIVE_COHORT.json.gz
```

- Actual cold production cohort SHA-256 `a31fbc58f0e7da42e50e5f98c92204088d3d43a184e586a59bbbb737094c1d35`.
- Raw owned-animal scope SHA-256 `ad9a12c8413c53a21388d6808d27034ab42cbd90527d77610a3ef509ee85ef69`.
