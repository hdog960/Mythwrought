# Duplicative RPG qualification

Candidate code `e720ec424ca723da853caeb9edf4f0134547a920`, Git tree `2c7cb2d36f49bd22f5493d1f1b3cce1c537cf7e5`. Measurements use Linux x64, Node 24.22.3, and Chromium 156.0.8078.79 with SwiftShader at a touch-enabled 844×390 CSS-pixel viewport. The complete candidate tree pins the harness, configs, dynamic dependencies and source assets for these scopes. The artifact manifest pins the raw results. These runs are newly executed local evidence. The ordinary checks cover the untouched paths on the public base. They remain scoped to that tree until the combined release is tested. [Artifact SHA-256 manifest](evidence/SHA256SUMS)

| Gate | Result and evidence |
| --- | --- |
| Temporal core and canonical source | 17/17 on the public-base candidate. Tested seed, spawn and clock reset, exact full-height per-column parity, true legacy landmarks and Veilreach upper geometry, negative coordinates, no camera/raycast/mesh admission, materialization deduplication, atomic discovery, temporal order across budget boundaries, contested gathering, construction, corrupt recordings, save/reload, actor inventory/equipment and statistics. [Log](evidence/native.txt) |
| Ordinary runtime | 115/115 across the selected native voxel, persistence, Creative, input, height and clock checks. Existing stock entry points and save formats are untouched by the patch. The integrated Create World and Freeplay/RPG checks remain open. [TAP](evidence/ordinary-regressions.txt) |
| Protected Alpha compatibility | 17/17 mounted additively in a detached checkout at `b9b5c1d5a32f98f496baa1250fa689d70f6861fc`, tree `ffe0460ad3fcf6078bcad47553d706822f5e9b4d`. The actual GI2 transaction reducer committed once across a lost response and repeated attempt. Its accepted historical output replayed without invoking the live writer again. [Native log](evidence/alpha-native.txt) · [GI2 log](evidence/alpha-gi2.txt) |
| Chromium journey and persistence | Canonical Veilreach seed 179, native physics, native voxel raycast and meshes, WebGL2 ghost, duplicate gathering, 30 explored columns before death and nine physical columns after death, preserved minimap, live IndexedDB reload and stale-writer refusal. Removing a completed save row caused an explicit error and the previous head remained readable. [Browser evidence](evidence/chromium.json) |

## Performance qualification

Each native case uses a fresh process. Each life contributes 60 movement samples, six accepted outcomes and one death. The shared and dispersed cases use a cheap controlled terrain source. The canonical case uses the actual Veilreach source on seed 179 and shares paths across eight lanes. The benchmark checks every action and terminal death. Canonical source generation runs in the native replay test. Outcome application uses an observing receipt port, with production RPG owner costs pending. A slice has at most 1,024 replay events and includes CPU instance collection. A nominal 16.667 ms simulation sample can require multiple slices. Peak RSS includes the Node process, compressed fixture input and generator caches. The independent browser render sweep holds positions fixed and calls `gl.finish()` after each render, with 18 measured draws per population. [Native benchmark data](evidence/benchmarks.json) · [Chromium render data](evidence/chromium.json)

| Historical lives | Canonical CPU slice p95 | Canonical CPU slice max | Canonical peak RSS | Chromium draw p95 | Instanced draw calls |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 10 | 2.94 ms | 4.69 ms | 190.16 MiB | 4.00 ms | 2 |
| 100 | 3.37 ms | 4.15 ms | 195.16 MiB | 2.60 ms | 2 |
| 500 | 4.34 ms | 6.58 ms | 193.21 MiB | 1.00 ms | 2 |
| 1,000 | 4.98 ms | 8.56 ms | 201.82 MiB | 1.10 ms | 2 |
| 5,000 | 3.75 ms | 8.25 ms | 250.98 MiB | 2.10 ms | 10 |
| 10,000 | 4.89 ms | 15.26 ms | 283.55 MiB | 4.30 ms | 20 |

The 10,000-life cases each replayed 670,000 events and 60,000 actions. The canonical case encoded 22,722,500 bytes, took 1.19 s to hydrate, and took 1.89 s wall time to process 1.4 s of simulated time. The dispersed 10,000-life test admitted 1,188 columns and recorded a 10.02 ms p95 and 81.58 ms maximum slice, with 4.10 s wall time. The results establish event completeness at these cohort sizes. High-population real-time playback, sustained iPhone memory, integrated rendering and physical-device frame-time qualification remain open. The observed 10,000-life backlog does not support a higher performance claim.

## Reproduce

Run from the code checkout. Node 24 and Playwright with Chromium available are the only test tools beyond the repository. An installed Chromium path can be supplied with `CHROMIUM_EXECUTABLE_PATH`. The browser runner uses a private loopback server.

```sh
node tests/duplicative-rpg.test.mjs
node --test --test-reporter=tap tests/voxel.test.mjs tests/persistence.test.mjs tests/creative-integration-g2.test.mjs tests/creative-integration/creative-history.test.mjs tests/creative-integration/g2b-feature-off.test.mjs tests/creative-integration/g2b-input-safety.test.mjs tests/world-clock.test.mjs tests/shared-world-height-h1-h2.test.mjs
node perf/duplicative-rpg.mjs
DUPLICATIVE_WEBGL_BENCH=1 node tests/duplicative-rpg-browser.mjs
```

For the protected Alpha check, make a detached worktree at `b9b5c1d5a32f98f496baa1250fa689d70f6861fc`. Overlay `src/duplicative-rpg/`, `tests/duplicative-rpg.test.mjs` and `tests/duplicative-rpg-alpha.mjs` from the pinned candidate. Run both test scripts directly there. The integration probe uses the canonical GI2 reducer with a controlled, single-action authority host. Stock combat, quests, agriculture, storage, dimensional travel and civilization still require their actual owner projections and an integrated release run.

### Stock Gleamstep acquisition and cold recovery

Serve the exact staged package using `node tools/devkit/preview.mjs 4173` from its checkout. In a shell with Playwright and Chromium available, run the stock harness with a fresh disposable Chromium profile. It checks one acquisition on original seed `1775983142` and its exact GI2/temporal receipts, removed voxel and inventory after an offline reopen. The two committed route files supply the previously verified stock approach.

```sh
VEILREACH_ORIGIN=http://127.0.0.1:4173/ \
DUPLICATIVE_STOCK_GROUND=docs/developer-checkpoints/evidence/2026-12-14/duplicative-rpg-gleamstep-ground-v1020-native.json \
DUPLICATIVE_STOCK_UPPER=docs/developer-checkpoints/evidence/2026-12-14/duplicative-rpg-gleamstep-upper-v1020-native.json \
DUPLICATIVE_STOCK_PROFILE=/path/to/disposable-profile \
DUPLICATIVE_STOCK_REPORT=/path/to/acquisition.json \
DUPLICATIVE_STOCK_RUSH_GOAL=acquire node tests/duplicative-rpg-stock-browser.mjs
```

Use `DUPLICATIVE_STOCK_RUSH_GOAL=approach` to walk the route, save through the game and close the browser before gathering. Keep the report and closed profile together. For an acquisition from that approach, use a disposable copy of the closed profile at the same origin and release, add `DUPLICATIVE_STOCK_RUSH_RESUME=/path/to/approach.json`, and set the goal back to `acquire`. The runner checks the saved revision, position and original source before using the stock Mine control. The native suite separately exercises a refused physical projection and a same-process receipt retry.

Use `DUPLICATIVE_STOCK_RUSH_GOAL=recover` with the same inputs to test the interrupted final lifetime checkpoint. After stock Mine, the runner aborts the one native IndexedDB transaction that would finalize the matching original GI2 outcome. It reads the exact staged request and compressed recording before reopening. The first offline boot must recover the original receipt, inventory and voxel once. The second must leave the cleared checkpoint and both receipts unchanged. The runner records the attempted and recovered active archive SHA-256 values. The optional same-release `DUPLICATIVE_STOCK_RUSH_RESUME` works for this goal as well.

The feature branch has no push-triggered qualification entries under its exact name. No workflow dispatch, merge, or deployment was performed. PR requirements and production approval remain with ALPHA 1.0 DEV. [Consolidation handoff](HANDOFF.md)
