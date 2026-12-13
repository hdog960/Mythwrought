# UNVERIFIED installed rotated-stair Underworld candidate

Qualified base `55c4a29b0acf695746ef81c207ef2cff614eea89`, sequence 1057, contains v922 runtime `f94a3172a6f7aaa1800a9e13f0bc449c8f5b75e9`. Candidate v923 `20261213-rotated-underworld-stairs-rc1` packages a distinct v120 world profile with quarter-turned poses of the original stair shapes. Existing native terrain protection, body and headroom, section geometry, coherent gallery, supported movement and dungeon placement checks still govern admission.

The ordinary typed New World entry in Alpha Preview first tries its original v48 profile. If the original generated-dungeon owner reports an incomplete Underworld route or missing native dungeon site, the existing locked admission writer tries v120 before reserving any profile or terrain bytes. The actual admitted identity governs the two profile writes and ordinary reviewed-settlement lookup. Other error kinds retain their current handling.

The formerly refused seed 181 admitted the original natural dungeon graph `fd1:82607a89532faf29`, connection `[393,-173,380]` and original socket `[457,-173,380]`. The native lowest landing is `[392,-175,384]`. All 111 original positions to the hub and return passed, with the full original cut digest and exact terrain bytes. Native route report SHA-256 `c61751ce39e3b50f811860cf5abf806cb46c90d1c6af12b81ee5886abd00134e`. The earlier v48 seed-30248 Oracle fixture reproduced exactly. The generated stage manifest verified 1,251 assets, SHA-256 `edfc340692784ef445154b1167d5859318f355a834af77a62e3f2424e4034b08`.

```sh
node --test --test-isolation=none --test-name-pattern='rotated original stairs admit seed 181' tests/manual-biomes/profile-world.test.mjs
node tools/world-ascension/survey-alpha-world-cohort.mjs --profile=v120 -- 181
node tools/world-ascension/audit-dungeon-landing-route.mjs /tmp/rotated-181-route.json docs/developer-checkpoints/evidence/2026-12-13/v923-business-seed-181-native.json
node scripts/ci/build-stage-cache-manifest.mjs --check
node tools/devkit/preview.mjs 4176
```

In a separate terminal, use the ordinary typed-seed browser route with Node 24.22.3 and Playwright 1.58.2 added to `NODE_PATH`:

```sh
VEILREACH_ORIGIN=http://127.0.0.1:4176/ \
  ALPHA_WA_DUNGEON_ROUTE=docs/developer-checkpoints/evidence/2026-12-13/v923-business-seed-181-native.json \
  ALPHA_WA_ADVENTURE_REPORT=/tmp/v923-181-installed.json \
  CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium \
  node tests/world-ascension-ordinary-adventure-browser.mjs --landing-to-hub-only
```

The installed replay should admit an unused typed seed 181 while the origin is disconnected, begin from the staged original lowest landing, follow stock Survival input to the exact original hub and recover both room receipts, terrain and the prior schema-1 save. The full installed surface route, broader generation cohort and physical iPhone qualification retain separate acceptance.
