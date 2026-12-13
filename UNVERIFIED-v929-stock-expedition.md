# Unverified v929 stock Verdant expedition and Underworld progress

The qualified integrated game remains `c820ecc2aa71253bd5c8f2f4d8d9192d8af0a392` at release `20261213-alternate-verdant-admission-rc1`. The last confirmed canonical checkpoint is sequence 1117 at `f8856d1a284d201f3d26f4d8370fc50559861616`. This snapshot adds qualification code only. The original runtime is served locally on port 4182.

The original alternate Verdant native report reproduced byte for byte with SHA-256 `c65c5f79ce42d8e109df38f2ae15d2ae8b54def951ca1ab557734e4ce8c93676`. The native controller used nine supported moves across seven reversible legs, 187 frames per direction, five exact original ore edits and unchanged Pack 2. The new installed stock runner still needs to complete the ordinary arrival, all five ore settlements, the rod, the original Glider, disconnected exact terrain and return. See the prepared-grounded expedition already qualified at the latest canonical checkpoint for the separate earlier proof.

```sh
live=http://127.0.0.1:4182/
evidence=docs/developer-checkpoints/evidence/2026-12-13
node tools/world-ascension/audit-aetherwilds-stock-expedition.mjs \
  /tmp/v929-native-stock-expedition-fresh.json \
  "$evidence/v929-business-alternate-verdant-expedition-plan.json" \
  "$evidence/v928-business-alternate-verdant-stock-native.json.gz"
NODE_PATH=/workspace/scratch/mythwrought-tools/node_modules \
  CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium VEILREACH_ORIGIN="$live" \
  AETHERWILDS_GATEWAY_PLAN="$evidence/v929-business-alternate-verdant-expedition-plan.json" \
  AETHERWILDS_STOCK_GATEWAY="$evidence/v928-business-alternate-verdant-stock-native.json.gz" \
  AETHERWILDS_STOCK_EXPEDITION="$evidence/v929-business-alternate-verdant-stock-expedition-native.json" \
  AETHERWILDS_SURVEY_REPORT=/tmp/v929-connected-stock-expedition-fresh.json \
  node tests/aetherwilds-verdant-gateway-browser.mjs
```

The seed-32232 stock spawn and Mine rehearsal on port 4182 was launched from the preceding qualified runner in session 14374. The new Verdant run waits for it in session 88264. Both roots and original input pairs are named in the active checkout. In future stock Underworld runs the test now writes each milestone and every 24 initial grounded stops atomically. Confirm that behavior on the next actual seed-86, seed-20 or seed-30248 run. The runtime route and receipt requirements are unchanged, and native proof and browser results have separate scopes.
