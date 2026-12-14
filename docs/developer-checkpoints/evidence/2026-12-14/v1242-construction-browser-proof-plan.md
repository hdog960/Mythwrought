# v1242 construction browser qualification

Use the private v1242 checkout after verifying its build and manifest. Record the actual release marker, implementation commit, stage manifest digest, Chromium version, fresh profile location and first failure. Run each browser flow in an assigned lane. Native passes and prior installed results retain their original scope.

## Original Desert oasis bridge

Use seed 42, generator `mythwrought-world-ascension-v45`, site `civ:surface-v1:42:2:-1`. The reviewed paved village has SHA-256 `c52e2728c100c53d9038bb1d5c8cd9c5e5755fa63418ebc1ff98b7c805a7e4ed`. The original bridge witness has SHA-256 `b3dae995c81b3acd826f323ec9adf6e6fb8fb37bdbea88e474fa32e861a10c70`. Reuse durable copies with those hashes. If needed, reproduce the paved bundle with the pinned Builder checkout. Generate the crossing input with the existing bridge audit. Use fresh output paths. [Oasis preparation procedure](../../../civilization/CONTINUATION.md)

```sh
node tools/civilization/audit-oasis-bridge.mjs DESERT_NATURAL_STAGE --crossed-save=BRIDGE_WITNESS
node tests/civ-closed-game-browser.mjs --surveyed-village=DESERT_NATURAL_STAGE --placement-identities --surveyed-oasis-bridge=BRIDGE_WITNESS
```

Run the browser harness from the v1242 checkout. It serves that checkout and verifies the original fixture hashes. Require interrupted base-primary repair, all seven timber cells, grounded stock movement from the original fishing shore and back, 49 original water sources, 432 retained cobbles, exact cold terrain and Pack 2 readback, and unchanged extension receipt revision 3 on replay. The native Pack 3 regression separately exercises a competing shape at `[1999,8,-525]`, compatible cold recovery and a mounted generation retained during placement. [Prior native evidence](../2026-12-04/v308-oasis-bridge-native.json) ? [Prior browser evidence](../2026-12-04/v308-oasis-bridge-browser.json)

## Historic Pack 3 v1 construction

Serve the verified v1242 stage on a separate loopback origin. Start with the genuine seed-179 settings Backup and Restore UI and the stock placement sequence already exercised by the browser harnesses. Use the actual on-screen Place control to establish an east-facing `pack3:069`, then download that archive. For the additional historic input, reorder the overlay fields to `entries, worldId, seed, format` and encode the same existing turn as `"east"` in that row. Keep the original symbol, coordinates, schema envelope and seed. [Pack 3 portable harness](../../../../tests/pack3-portable-browser.mjs) ? [Stock Place and WebGL harness](../../../../tests/pack3-live-webgl-browser.mjs)

Import that exact fixture through the Settings file picker with the existing confirmation. Capture the resulting exact primary bytes, the visible roof and the resolved east orientation. Re-export through the Settings control and compare the decoded overlay including property and row order. Use the stock Place control at a different verified empty neighboring cell. Require the original roof and new shape to remain present and the exact imported primary to occupy `:previous-good`. Compare the original schema-1 bytes before and after. Cold reopen with the same installed profile and verify exact cells and history again. If the run includes a completed service-worker cache and a blocked origin, report the separate offline result. Retain the archive, before/after hashes, screenshot and error log. The native regressions separately cover byte-only replacement and an unsupported in-memory mutation. [Native Pack 3 verification](../../../../tests/pack3-portable.test.mjs)

These are prepared proof steps. The receiving checkpoint records actual browser and release results individually.
