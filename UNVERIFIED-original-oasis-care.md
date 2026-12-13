# Original oasis Water action

Exact v928 `384d84bc5fa73fd4f12181cbdda725ed935b9b07` serves port 4181. Seed 30248 v48 preserves the original Pack 2 oasis source at `[1450,7,1606]`. The native audit found an original dry cow stance `[1450.5,8,1607.5]` and supported player stance `[1451.5,8,1607.5]`. The existing owner tamed a prepared cow, saved its Stay order, admitted its first original water action, saved 120,000 milliseconds of care, and refused a duplicate. The original terrain and Pack 2 bytes match.

The installed rehearsal creates the original world through stock New World before loading the prepared owned roster. It stages the player at the verified stance and uses the actual Water control on its original generated source. The test cold reads the exact roster and terrain after disconnecting the origin. This scope has a prepared animal and initial stance. The naturally connected pasture and water route and breeding retain their independent acceptance. Installed results remain pending.

```sh
evidence=docs/developer-checkpoints/evidence/2026-12-13
node tools/world-ascension/audit-original-oasis-livestock-care.mjs /tmp/mythwrought-original-oasis-native.json "$evidence/v928-business-oasis-30248-native-cow-navigation.json"
NODE_PATH=/workspace/scratch/mythwrought-tools/node_modules \
  CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium \
  VEILREACH_ORIGIN=http://127.0.0.1:4181/ \
  ALPHA_ORIGINAL_OASIS_CARE="$evidence/v928-business-original-oasis-owned-cow-native.json" \
  ALPHA_ORIGINAL_OASIS_CARE_REPORT=/tmp/mythwrought-original-oasis-water-installed.json \
  node tests/original-oasis-livestock-water-browser.mjs
```
