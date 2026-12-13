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

## v924 original stair scenery clearance

The installed v923 seed-181 replay completed the 111-position hub approach from its staged original lowest landing. Both room receipts, the exact terrain and the historical schema-1 save reopened offline. The dedicated full native route audit then found two cave scenery obstructions before the lowest landing. Runtime v924 validates scenery mounts against the swept body envelope of the retained stair route in the new v120 profile. Unobstructed original mounts retain their appearance and position. The placement owner can try its next fitting original orientation or support at an obstructed site. The original cuts, terrain, blocks and dungeon source retain their exact identities.

All 627 original positions pass both directions with mounted scenery at 60 simulation steps per second. The route begins at `[479,7,433]`, reaches the original lowest landing after position 516 and ends in the original hub. First Descent has 202 source-owned passage positions along this route. Native terrain and mounted movement both used 12,575 forward and 9,265 reverse steps. The new full native fixture SHA-256 is `c156bdcd3d1f3e13804d90803ad9732227928d3aea35587ea8c1422726846108`. Candidate v924 `20261213-rotated-underworld-stairs-rc2` verifies all 1,251 stage assets with manifest SHA-256 `58f84eec4a3801742dd08a73b900767131fe23dea5b34176841fa692ee982c85`.

```sh
node tools/world-ascension/audit-rotated-underworld-descent.mjs /tmp/rotated-181-exact-descent.json
node scripts/ci/build-stage-cache-manifest.mjs --check
node tools/devkit/preview.mjs 4177
```

In a separate terminal, with the pinned Playwright in `NODE_PATH`, use the original surface entry as the sole staged pose. The ordinary typed seed admission, First Descent, underground course, original room observations and cold recovery of both journals use the normal isolated preview runtime.

```sh
VEILREACH_ORIGIN=http://127.0.0.1:4177/ \
  ALPHA_WA_DUNGEON_ROUTE=docs/developer-checkpoints/evidence/2026-12-13/v924-business-seed-181-exact-descent-native.json \
  ALPHA_WA_ADVENTURE_REPORT=/tmp/v924-181-full-installed.json \
  CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium \
  node tests/world-ascension-ordinary-adventure-browser.mjs --rotated-surface-to-hub
```

This installed check is pending, as are the full spawn approach and physical iPhone acceptance. The last integrated runtime is v922.

The v48 seed-30248 regression also passed all 721 native positions and the established 726-position mounted detour, keeping the original fixture's scenery refusal at position 106.
