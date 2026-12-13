# Replay the original dungeon journal on integrated v929

The exact v921 Survival replay recovered the original 28-receipt third landing and subsequently completed the original fourth and fifth hatches and Oracle Lens with 50 exact offline receipts. The current rehearsal opens integrated v929, admits the same original v48 seed through the preview controls, restores the exact captured v921 third-landing journal and checks that v929 accepts its original owner scope. It begins later stock play at the prepared original grounded third landing. Its distinct save-compatibility scope uses a fresh browser and an authenticated older journal. The existing public worker upgrade is covered by its separate exact installed runs.

Use the original five-hatch and Oracle fixture with raw SHA-256 `9a5dd9b629808f118b3479f9d6a53d4c919e48ac99e08504a09f3fba75091e76` and the existing captured third landing. The candidate must report `20261213-alternate-verdant-admission-rc1` before the older journal is restored.

```sh
evidence=docs/developer-checkpoints/evidence/2026-12-13
NODE_PATH=/workspace/scratch/mythwrought-tools/node_modules \
  CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium \
  VEILREACH_ORIGIN=http://127.0.0.1:4182/ \
  ALPHA_WA_DUNGEON_FIRST_HATCH=/workspace/scratch/mythwrought-lowest-arena-combat-native.json \
  ALPHA_WA_E75_ROOM_APPROACH="$evidence/v921-business-e75-room-approach-native.json" \
  ALPHA_WA_UPPER_GUARD_BASELINE="$evidence/v921-business-e75-original-beast-defeat-progress.json.gz" \
  ALPHA_WA_ORIGINAL_THIRD_LANDING="$evidence/v921-business-original-third-landing-progress.json.gz" \
  ALPHA_WA_LANDING_TARGET_RELEASE=20261213-alternate-verdant-admission-rc1 \
  ALPHA_WA_ADVENTURE_REPORT=/tmp/mythwrought-v929-historical-dungeon-journal-installed.json \
  ALPHA_WA_ADVENTURE_PROGRESS=/tmp/mythwrought-v929-historical-dungeon-journal-progress.json \
  node tests/world-ascension-ordinary-adventure-browser.mjs --continuous-dungeon-walk --defend-original-e75 --defend-original-upper-guards
```
