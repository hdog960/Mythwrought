# Unverified original stock Underworld progress reporting

The qualified canonical base is `cbbb6d47e856bf571121a461504143cd40f04438`, sequence 1120. Its runtime is v930 `c8b864f3d396279529bd7d936e4e9ef307e1643f` with stage manifest SHA-256 `fc16b82e81e06ee4e3e235a5c29e63becf0ff5b30703ae28f288321733388a74`. This recovery changes only the installed test runner. It saves the real spawn, validated grounded route progress every 24 stops, First Descent and original Mine milestones through the existing atomic report writer. Syntax and whitespace checks pass. The complete seed-86 installed stock replay is pending.

The exact candidate is available at private loopback port 4183 in the originating workspace. The source inputs are the original native gzip files tracked at the qualified base, authenticated by the installed runner. Use a fresh output path for each attempt.

```sh
evidence=docs/developer-checkpoints/evidence/2026-12-13
gzip -dc "$evidence/v928-business-seed86-rotated-stock-spawn-native.json.gz" > /tmp/mythwrought-seed86-spawn.json
gzip -dc "$evidence/v928-business-seed86-rotated-surface-to-hub-native.json.gz" > /tmp/mythwrought-seed86-surface.json
NODE_PATH=/workspace/scratch/mythwrought-tools/node_modules \
  CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium \
  VEILREACH_ORIGIN=http://127.0.0.1:4183/ \
  ALPHA_WA_SPAWN_ROUTE=/tmp/mythwrought-seed86-spawn.json \
  ALPHA_WA_DUNGEON_ROUTE=/tmp/mythwrought-seed86-surface.json \
  ALPHA_WA_ADVENTURE_REPORT=/tmp/mythwrought-v930-seed86-stock-installed.json \
  ALPHA_WA_DUNGEON_IMAGE=/tmp/mythwrought-v930-seed86-stock-hub.png \
  node tests/world-ascension-ordinary-adventure-browser.mjs --rotated-surface-to-hub
```

The earlier native seed-86 stock course and installed prepared lowest-to-hub proof retain their own scope. The complete original stock-spawn-to-hub replay already passed on v929 seed 32232. This recovery snapshot carries no writer authority and does not qualify a runtime or grant release approval.
