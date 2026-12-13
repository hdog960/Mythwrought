# Continue the captured original third landing

The exact v921 installed rehearsal restored the second landing and used the stock controls to defeat the original Hollow Beast, claim `k2`, open `e106` and walk into `r3.0`. It recovered the exact 28 receipts and all three open hatch projections through the offline worker. A test initialization script tried to read localStorage on an inert `about:blank` document, leaving one setup error and a nonzero exit. The recovery named in the continuity record separately corrects that setup error for an exact third-hatch retry.

This lower-floor rehearsal starts with the authentic 28-receipt journal, opens the offline worker and verifies the original three hatch projections. It places the fresh player at the original grounded third landing before stock gameplay resumes. All later hatch, boss, reward and cold checks use the original controls. The captured journal raw SHA-256 is `610b5f1564aa15147460a2efa181a691281ac79f191e9de3bcf4c88e2d06851f`. Use the original lowest arena combat fixture with raw SHA-256 `9a5dd9b629808f118b3479f9d6a53d4c919e48ac99e08504a09f3fba75091e76`.

```sh
evidence=docs/developer-checkpoints/evidence/2026-12-13
NODE_PATH=/workspace/scratch/mythwrought-tools/node_modules \
  CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium \
  VEILREACH_ORIGIN=http://127.0.0.1:4175/ \
  ALPHA_WA_DUNGEON_FIRST_HATCH=/workspace/scratch/mythwrought-lowest-arena-combat-native.json \
  ALPHA_WA_E75_ROOM_APPROACH="$evidence/v921-business-e75-room-approach-native.json" \
  ALPHA_WA_UPPER_GUARD_BASELINE="$evidence/v921-business-e75-original-beast-defeat-progress.json.gz" \
  ALPHA_WA_ORIGINAL_THIRD_LANDING="$evidence/v921-business-original-third-landing-progress.json.gz" \
  ALPHA_WA_ADVENTURE_REPORT=/tmp/mythwrought-v921-accounted-third-landing-installed.json \
  ALPHA_WA_ADVENTURE_PROGRESS=/tmp/mythwrought-v921-accounted-third-landing-progress.json \
  node tests/world-ascension-ordinary-adventure-browser.mjs --continuous-dungeon-walk --defend-original-e75 --defend-original-upper-guards
```
