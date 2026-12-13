# Continue the captured original second landing

The exact v921 installed run reached `r2.0` at revision 20 with both original upper guard defeats and all 18 original receipts. The exact captured progress expands to SHA-256 `307489dcd30449f7c8f715fbe36b7e2881da7f9d09fd362199acbb082bbed62c`. That run continued to `r2.6` at revision 22 and the player died before striking the original Hollow Beast.

This independent Survival course opens a fresh offline browser, restores only the captured journal bytes, confirms both original open hatches and positions the fresh player at the original grounded second landing. The following traversal, combat, key, hatch, and cold recovery use the original game and controls. This run starts at the prepared second landing. It leaves the earlier continuous descent as a separate acceptance gate. The third-hatch fixture SHA-256 is `8dafeb8418ca094abb0c58ba92e9974fa91b0f0e1f0686e7f8b81b579b67e39e`.

```sh
evidence=docs/developer-checkpoints/evidence/2026-12-13
NODE_PATH=/workspace/scratch/mythwrought-tools/node_modules \
  CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium \
  VEILREACH_ORIGIN=http://127.0.0.1:4175/ \
  ALPHA_WA_DUNGEON_FIRST_HATCH=/workspace/scratch/mythwrought-v921-third-hatch-installed-fixture.json \
  ALPHA_WA_E75_ROOM_APPROACH="$evidence/v921-business-e75-room-approach-native.json" \
  ALPHA_WA_UPPER_GUARD_BASELINE="$evidence/v921-business-e75-original-beast-defeat-progress.json.gz" \
  ALPHA_WA_ORIGINAL_SECOND_LANDING="$evidence/v921-business-upper-guard-second-landing-progress.json.gz" \
  ALPHA_WA_ADVENTURE_REPORT=/tmp/mythwrought-v921-original-second-landing-installed.json \
  ALPHA_WA_ADVENTURE_PROGRESS=/tmp/mythwrought-v921-original-second-landing-progress.json \
  node tests/world-ascension-ordinary-adventure-browser.mjs --continuous-dungeon-walk --defend-original-e75 --defend-original-upper-guards
```
