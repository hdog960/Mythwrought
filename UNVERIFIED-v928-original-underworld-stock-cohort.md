# Original seed 20 and 32232 stock Underworld routes

Exact v928 `384d84bc5fa73fd4f12181cbdda725ed935b9b07` serves `20261213-underworld-new-world-rc1` on immutable preview 4181. The original v48 source and normal typed New World control are required in both cases. Native Survival controllers passed the complete 1,289-position seed-20 route and complete 1,277-position seed-32232 route in both directions. The latter removed two original giant stalagmites through the existing Mine authority. Each original schema-1 terrain save remained exact. The expanded installed scenarios are pending.

Decompress the exact seed-32232 spawn and surface reports into fresh local paths. The surface report begins at the original exposed entrance. The spawn report covers the real stock start through that exact entrance.

```sh
evidence=docs/developer-checkpoints/evidence/2026-12-13
gzip -cd "$evidence/v928-business-seed32232-original-stock-spawn-native.json.gz" > /tmp/mythwrought-seed32232-spawn.json
gzip -cd "$evidence/v928-business-seed32232-original-mine-surface-to-hub-native.json.gz" > /tmp/mythwrought-seed32232-surface.json
NODE_PATH=/workspace/scratch/mythwrought-tools/node_modules \
  CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium \
  VEILREACH_ORIGIN=http://127.0.0.1:4181/ \
  ALPHA_WA_SPAWN_ROUTE=/tmp/mythwrought-seed32232-spawn.json \
  ALPHA_WA_DUNGEON_ROUTE=/tmp/mythwrought-seed32232-surface.json \
  ALPHA_WA_ADVENTURE_REPORT=/tmp/mythwrought-seed32232-stock-mine-installed.json \
  node tests/world-ascension-ordinary-adventure-browser.mjs --rotated-surface-to-hub --mine-original-scenery
```

For seed 20, use `v928-business-seed20-original-stock-spawn-native.json.gz` and `v928-business-seed20-original-surface-to-hub-native.json.gz`, fresh outputs and `--rotated-surface-to-hub` alone. Each installed run verifies the original First Descent receipts, lowest landing, original dungeon hub, exact terrain and historic save offline. Seed 32232 also needs both original scenery sidecars to agree exactly after cold reopen.
