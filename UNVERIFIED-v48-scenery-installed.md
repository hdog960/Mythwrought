# Unverified installed v48 cave scenery replay

The runner is based on canonical checkpoint 1069 `e02a26915bbc8e3b96f61592dbe14394e12885d6` and the exact integrated v927 runtime `68992a20e7096fc8f33cfa8802859feb50e36e8f`. Use the immutable v927 loopback on port 4180. The native route fixture uses the original v48 seed −1247 and its original surface, lowest landing, connector and hub. Two mounted formations blocked the direct route until the existing Mine owner removed the exact crystal shard and small stalagmite. Native terrain bytes and the original dungeon cut set matched both before and after. Both scenery records recovered the two original instance IDs when the scene reopened.

Use the exact fixture in the canonical evidence directory and the pinned Chromium and Playwright setup. This stock replay stages the original surface entrance after typed New World and uses the original grounded Mine stances. It verifies the actual target, both original scenery records, the original hub, the landing marker and the historical save after disconnection. The installed result remains pending.

```sh
canonical_evidence=/workspace/Mythwrought/docs/developer-checkpoints/evidence/2026-12-13
gzip -dc "$canonical_evidence/v927-business-v48-seed-minus1247-scenery-mining.json.gz" > /tmp/v927-v48-seed-minus1247-mining-fixture.json
VEILREACH_ORIGIN=http://127.0.0.1:4180/ \
  ALPHA_WA_DUNGEON_ROUTE=/tmp/v927-v48-seed-minus1247-mining-fixture.json \
  ALPHA_WA_ADVENTURE_REPORT=/tmp/v927-v48-seed-minus1247-installed.json \
  CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium \
  node tests/world-ascension-ordinary-adventure-browser.mjs --rotated-surface-to-hub --mine-original-scenery
```

The separate −941 native route requires five original removals. Its v48 profile has an independent native scope. Ordinary typed seed −941 keeps the current Verdant gateway selection.
