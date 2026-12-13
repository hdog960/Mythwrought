# Defend the original upper passage before the third hatch

The installed v921 `k2` course already defeated the original Hollow Beast in ten stock strikes and recovered its real revision-21 defeat. It took the original third key at revision 23 and the player respawned on the e65 return. The exact prior failure and authenticated defeat are preserved separately.

Exact native v921 used the stock creature authority to defeat the original Soulbound Guardian in `r0.10` in ten unarmed strikes and the original Grave Crawler in `r0.12` in three. It finished the original upper course with 81 health and unchanged terrain. This native scope uses staged room observations. The installed replay uses the existing original player course, checks the actual living actors within stock reach, and uses ten and three real Mine touches. It requires the original room and key receipts with their serial revisions shifted only by the two authentic extra upper defeat receipts. The original Beast must still be defeated separately. The expected full cold journal contains 28 receipts, including all three original defeats.

```sh
evidence=docs/developer-checkpoints/evidence/2026-12-13
NODE_PATH=/workspace/scratch/mythwrought-tools/node_modules \
  CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium \
  VEILREACH_ORIGIN=http://127.0.0.1:4175/ \
  ALPHA_WA_DUNGEON_FIRST_HATCH=/workspace/scratch/mythwrought-v921-third-hatch-installed-fixture.json \
  ALPHA_WA_E75_ROOM_APPROACH="$evidence/v921-business-e75-room-approach-native.json" \
  ALPHA_WA_UPPER_GUARD_BASELINE="$evidence/v921-business-e75-original-beast-defeat-progress.json.gz" \
  ALPHA_WA_ADVENTURE_REPORT=/tmp/mythwrought-v921-upper-guards-installed.json \
  ALPHA_WA_ADVENTURE_PROGRESS=/tmp/mythwrought-v921-upper-guards-progress.json \
  node tests/world-ascension-ordinary-adventure-browser.mjs --continuous-dungeon-walk --defend-original-e75 --defend-original-upper-guards
```
