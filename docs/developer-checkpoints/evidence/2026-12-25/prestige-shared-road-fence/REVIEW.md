# Prestige watchtower review on ec59f7b6d

- Mythwrought development `ec59f7b6d102c056535bae495ade9d4168d139a5`, detached. Builder `adcdef7351e4c18a0129c50624cad4f7889e828b`, Node 24.22.3 on Linux.
- The patch changes two version checks in `src/civilization/placement-stage.mjs` and extends `tests/civ-shared-road-bank-stage.test.mjs`. No change to stage encoding, permitted bytes, support, authority, native surveying, deadlines, ranking or production approval.
- The native reports and pair came from fresh frozen-source town probes. No paid service, private profile, installed browser run, gameplay receipt, publication or qualification. The original owner-local Gizmo file was unavailable. Compare both record digests below before calling it the same pair.

## Desert 27193, region [-2,-6]

The original identity is `r3:watchtower:desert:large:2` at `d18a926a85bb496fcfe568f9ca408632e9ce78cd2a9064354d0da35580d0b2b4`. Turn 0 at [-1267,11,-4182] yielded five road cells. The unchanged native JSON has SHA-256 `9608be1e478d99e9d41adaf7761c06a7ff623163661e67e5ac61526d1744df11` after decompression.

| Exact record | SHA-256 |
|---|---|
| v12 placement | f05e3b0ab27c1106965621c2d8993185085fa7a3e3dacf1049acfc7c27165ddc |
| v13 paving | 7b7b7752b330bff8c27ce40a591ac03686d274e2b089e2d9b9f3cc87c2886769 |

On stock, `placement-stage.mjs:493–505` validates and expands v13. The probes at 534–543 miss that version. In `placement-owner.mjs:212–255` the active owner has a current lock but the writer does not receive the fenced prefix and `isCurrent`. The guard at `placement-save-repair.mjs:112–117` refuses the write, surfaced by `road-placement.mjs:47–52`. Recognize Pack 3 and the construction fence from the verified v13 before-image. An unverified envelope flag cannot authorize access.

| Group | Placement before | Placement after = paving before | Paving after |
|---|---|---|---|
| Base | 36 / 99 / – | 95433 / 95496 / 36 | 95523 / 95586 / 95433 |
| Profile | 169 / 169 | unchanged | unchanged |
| Pack 2 | – / – / – | – / – / – | 281 / 368 / – |
| Manual 1/4 | – / – | 423215 / 183 | unchanged |
| Pack 5 | – / – / – | 137713 / 148166 / – | unchanged |
| Pack 3 | – / – | 100542 / – | unchanged |
| Construction fence | – | 174 | unchanged |

Sizes are UTF-8 bytes by slot. Dashes are null. `before.json` and `after.json` carry SHA-256 per occupied slot. The handoff matched all slots and serialized order. The expanded paving target orders shared keys differently from a live read. Deep equality matched every string and null without normalization. The patch never rewrites or sorts a bank.

| Operation | Observed time |
|---|---:|
| Native Desert probe including road | 61.242 s wall, 59.228 s reported, 12.424 s world |
| Stock placement / refused paving | 506.335 / 286.586 ms |
| Corrected placement / staged paving | 489.442 / 612.191 ms |
| Stock native primary readback on exact targets | 7249.981 / 429.648 ms, no repairs |
| Focused tests | 13 passed, 0 skipped, 4.699 s wall |

These are individual samples. The memory test follows the two-draft pattern in `tests/civ-manual14-expanded-settlement-native.mjs:116–135`. It exercises the actual exclusive owner, preparation, exact native write and readback. It has no UNI finalization or installed-browser authority. Loss of lease, witness replacement, foreign fence, missing Pack 3 and an out-of-order write each refused without additional bank mutations. The independent tracked regression expands the Manual14 bank of the existing Moonbloom test input in memory only. No private file is needed by the test suite.

## Snow 180, region [-3,-7]

`r3:watchtower:snow:large:2` at `4cbe55a481e480009f4dc2ed16a4980b249b1f169e1539d886b1a1f7701218e3` refused at turn 0, origin [-1954,8,-5039]. Wall time 72.111 s, reported 70.101 s including 29.262 s world. The stack in `snow.json` reaches structural floor placement. The first row derived from the pinned overlay is [3,1,0], world [-1951,9,-5039]. The error itself reports no coordinate. `snow-support.json` records the separate source and physical controls, 682.201 ms.

The only reviewed binding at `reviewed-watchtower-variant2-surfaces.mjs:89–96,150–158` is north-facing `pack5:081` with `moonwoven-glaze-sandstone-backed`. The layer at `src/pack5-integration/construction-layer.mjs:38–50,121–143` requires a full solid `biome130:006` below it. The positive substrate control succeeded. Builtin stone, air and a stacked inset each refused. The two thin options top out at 0.128 and 0.15 cells and cannot replace a full bearing plane. No decorative selection resolves these issues.

Keep Snow parked. A support design retaining the approved finish would need separate explicit review for each role.

- **Floor**. All 2,003 cells sit on `builtin:stone`. A same-cell, full-height floor certified for that actual foundation would need to retain the authored plane, relief and Manual14 mount strength. The present wind sandstone check must stay strict.
- **Walkable roof at local Y19**. Of 1,064 Moonwoven cells, 969 have no backing. Of the 95 directly above full `pack1:002` walls, 91 have uninterrupted wall columns to the floor. Four cross gaps at X15/16, Z0/57, Y2–4. Grid paths to the 91 columns extend up to 15 cells. Connectivity confers no load-bearing authority. A genuine spanning deck would need certified load paths to supported walls, preserved stair and lookout heights, ordered restore and refusal of anchor loss. Stock supplies no such span.
- **Inset stack**. [3,2–4,16] sits on the floor and two lower insets. This needs its own verified support chain through the actual floor, including removal and reload. No inferred wall or decorative choice.

## Independent review from an exact detached root

Set KIT to the absolute extracted path and BUILDER to the unchanged frozen Builder checkout. The commands use the enclosed native pair. No site generation is required.

```sh
test "$(git rev-parse HEAD)" = ec59f7b6d102c056535bae495ade9d4168d139a5 || exit 1
test -z "$(git status --porcelain)" || exit 1
(cd "$KIT" && sha256sum -c SHA256SUMS) || exit 1
pair="$KIT/Desert-27193-native-pair.json.gz"
node --input-type=module - "$pair" < "$KIT/probe.mjs"
git apply --check "$KIT/ec59f7b6d-shared-road-fence.patch" && git apply "$KIT/ec59f7b6d-shared-road-fence.patch" || exit 1
node --test --test-reporter=spec tests/civ-shared-road-bank-stage.test.mjs tests/civ-manual14-fenced-placement.test.mjs tests/civ-reviewed-moonwoven-floor.test.mjs
node --input-type=module - "$pair" < "$KIT/probe.mjs"
node --input-type=module - "$pair" "$KIT/after.json" < "$KIT/reopen.mjs"
BUILDER="$BUILDER" node --input-type=module - "$KIT/snow.json" < "$KIT/snow-support.mjs"
```

The probe prints observations for both outcomes. Check the paving state and slot comparisons, not just process exit. The stock result is a refusal with no partial writes. The corrected state is staged. The readback command uses read-only target images tied to the exact paired hashes.

For provenance, the native invocation used `node tools/civilization/audit-original-city-service-terrain.mjs "$BUILDER" "$OUTPUT" "$SEED" mythwrought-world-ascension-v120 "$REGION" --town-module-probe --turn=0 --terrain-reach=96 "$ID"` with each exact town and source above. The two independent native jobs overlapped. Their elapsed times should not be summed as a single qualification time.
