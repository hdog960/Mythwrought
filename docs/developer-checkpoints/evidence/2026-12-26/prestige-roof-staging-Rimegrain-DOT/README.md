# Rimegrain Cross-Spine Bakery · renderer handoff

Apply `roof.patch` to development `e2c5c9fa8e181a5d9bba8774dc45b511177a4bc9`. A second detached checkout accepted the patch and ran the canary. The patch changes seven existing source files and adds one test file. The only changes in main and settlement materialization pass the existing cached transparent span for accounting. No new runtime module, release stamp, service worker, source authority, placement, collision, view, shader, gameplay or retry changes are included.

## What failed

At seed 27611, Frostfold region [-2, 0], plot [-1185, 7, 487], turn 0, both surface owners are ordinary Pack 3 roofs. Source `r2:bakery:snow:small:01` has SHA-256 `3d1b6429fec3cc0257f264dd9ec17c4e4769067db3ea9c6960fe5b865c1893fe`.

The old preflight charged the full raw mesh and fittings, plus a second allocation for the complete indexed roof prefix, suffix instances, selectors and working storage. It rejected the packet before drawing. The inputs are deterministic, so retries cannot reduce that reservation. The unchanged stage cap is 2,097,152 bytes. The ordinary resident limit is 884,736 bytes.

| Bytes | -72,32 | -73,32 |
|---|---:|---:|
| Raw surface | 1,719,360 | 1,865,808 |
| Opaque fittings | 116,640 | 114,048 |
| Prefix vertices | 271,440 | 312,156 |
| Prefix indices | 38,100 | 43,980 |
| Instance attributes | 35,640 | 14,472 |
| Selector | 26 | 20 |
| Remap and largest tile source | 12,574 | 12,574 |
| **Original refusal** | **2,193,780** | **2,363,058** |
| New temporary index backing | 47,760 | 51,828 |
| Patched opaque peak | 1,896,360 | 2,044,278 |
| Cached transparent fittings | 16,848 | 29,808 |
| **Patched staging including transparent** | **1,913,208** | **2,074,086** |
| Remaining staging | 183,944 | 23,066 |
| **GPU bytes including transparent** | **819,542** | **877,994** |
| Remaining resident | 65,194 | 6,742 |

The stage metric follows the engine's typed backing-store ledger. It is distinct from process memory, JS objects, driver memory and independently allocated test references. The patched peak charges both complete input backing stores, the complete new tail index backing, selector, scratch and the cached transparent backing. The old opaque gate excluded transparent fittings. The ledger counts shared views once. GPU accounting uses actual upload lengths with a single terrain element buffer and the original roof selector charges.

## Implementation

Only an over-cap instance plan on an exclusively owned, full, ordinary ground surface with plain fittings can enter the fallback. The normal path retains its existing budgets and behavior.

1. Split on a six-vertex boundary. Use the stock nine-word triangle-pair planner on the tail and fold it left. The freed bytes hold the head indices. Pack the two spans together using in-place copies.
2. Reserve aligned views in the remaining raw buffer. Write the roof prefix elements directly into their final element stream suffix. The planner reads each element before rebasing it in place. The original instance builder still validates and emits every suffix quad.
3. After rebasing, reuse the head space for style IDs and the tail index buffer for the zero-padded lookup texture. Store positions in the already consumed front of the raw buffer. Keep the existing ordinary shared-index designation with no expanded owner rights.
4. Reject insufficient space, overlap, malformed data, address overflow or excess resident bytes. The fresh raw input is consumed on this path, including on a late rejection. As in other owned paths, rebuild a fresh mesh for another attempt.

## Evidence and limits

The held B pair was unavailable. The diagnostic verifies the pinned bakery source and contract, opens only the pristine before-bank of archived #555 for the same seed, verifies zero edits, discovers the site, runs the stock hill preparation and trade materializer, then meshes the two requested chunks. The isolated reconstruction assumes no reservations and no approach fill. It does not recreate the full road, workers or save. The original code reproduced both supplied failure byte counts exactly. Raw, fitting and roof collision hashes match between runs.

After normal composition, independent controls rebuild the surface and compare 797,859 vertex words, 147,036 ordered indices and all 1,392 roof instances with the stock plan. Every roof cell's collision shape and entry is checked before and after composition. Both original selector layouts run. The checked-in Rimegrain proof at seed 1518278573 was refused by pair mode.

The WebGL2 canary uses Chromium 156, ANGLE and Mesa llvmpipe. It passes the two actual output backings with their original typed offsets, and the transparent stream, to a local isolated canvas. It compiles the checkout's material shaders and uses stock style and instance upload and draw functions. Each 512×512 top-down view submits all opaque indices, roof instances and transparent vertices. The instance pass changed 7,031 and 2,733 pixels respectively. Both reported GL error 0. An overhead view can obscure transparent geometry. Its full streams were submitted and charged. This is a software-rendered diagnostic. The sealed installed camera frames, final catalog acceptance and iPhone remain unverified.

The 59 focused tests passed including five new controls. The broader run had 70/82 passing before and 75/87 after, with identical 12 failures. Eleven GPU edit-batch cases reference an unavailable effectiveUpperOwnerCapacity in their extracted test harness. One upper no-roof case expected a 1.5 MiB refusal. See `measurements/broad.json` and both complete logs. None of those tests were modified.

## Replay

Run from a clean detached checkout at the pinned base using Node 24 and Bash. Keep the extracted handoff elsewhere and substitute its absolute directory below. The checkout must have the pinned Git objects. WebGL mode uses the repository's available Playwright and Chromium. The recorded run used Playwright 1.62.1.

```bash
D=/absolute/path/to/RimegrainRoof
(cd "$D" && sha256sum -c SHA256SUMS)
node "$D/diagnose.mjs" --baseline > before.json
git apply --check "$D/roof.patch"
git apply "$D/roof.patch"
bash "$D/run-tests.sh"
export CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium
export LP_NUM_THREADS=2
export CHROMIUM_ARGS="--use-gl=angle --use-angle=gl-egl --ignore-gpu-blocklist --js-flags=--max-semi-space-size=64"
node "$D/diagnose.mjs" --gl > after.json
node "$D/compare.mjs" before.json after.json
```

Omit `--gl` for the CPU diagnostic alone. To use the held B pair, add `--pair=/absolute/path/to/pair.json` to both diagnostic runs. This mode verifies seed, generator, site, consecutive placement and paving, plot and source, then opens the staged bank. It also requires the two recorded fault totals. A mismatch stops the diagnostic. No proof files or saved worlds are changed.

For integration, merge the two call-site options if other changes touch those lines, regenerate normal release seals through the existing owner workflow, and rerun both actual installed cameras on the held pair. Watch -73,32 particularly because its remaining resident margin is 6,742 bytes. The retry counter and visual acceptance rules are unchanged. Cold555 is a separate unchanged artifact.
