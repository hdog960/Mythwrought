# Original third-hatch room defense

Exact v921 serves the original seed-30248 v48 dungeon on immutable port 4175. The range-aware attempt replayed all 18 prior receipts exactly and reached `r2.6` at revision 20. The same original Hollow Beast stayed at 74 health beyond the stock attack range from the main passage. Waiting at the two supported passage stances led to a Survival respawn. The failed session and its exact `r2.6` milestone are independently archived.

The native original room audit passed all six clear supported positions from `[875,−170,159]` to `[875,−170,154]` and back in 72 frames each way with the original first two hatches projected. Its endpoint had a clear line to the earlier installed Beast position at 1.685 blocks. The fallback limits the two exposed corridor waits to 350 milliseconds each, checks live attack range at each original room position, and walks the same visited room branch back after the authentic defeat. The existing route without the optional room fixture retains its behavior. All original ordered receipts, stair cells and cold saves remain required. The original lowest starting position is the separate earlier staging boundary.

```sh
evidence=docs/developer-checkpoints/evidence/2026-12-13
NODE_PATH=/workspace/scratch/mythwrought-tools/node_modules \
  CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium \
  VEILREACH_ORIGIN=http://127.0.0.1:4175/ \
  ALPHA_WA_DUNGEON_FIRST_HATCH=/workspace/scratch/mythwrought-v921-third-hatch-installed-fixture.json \
  ALPHA_WA_E75_ROOM_APPROACH="$evidence/v921-business-e75-room-approach-native.json" \
  ALPHA_WA_ADVENTURE_REPORT=/tmp/mythwrought-v921-e75-room-defense-installed.json \
  ALPHA_WA_ADVENTURE_PROGRESS=/tmp/mythwrought-v921-e75-room-defense-progress.json \
  node tests/world-ascension-ordinary-adventure-browser.mjs --continuous-dungeon-walk --defend-original-e75
```
