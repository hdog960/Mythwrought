# Installed livestock maturation after a stock birth

Exact v928 `384d84bc5fa73fd4f12181cbdda725ed935b9b07` serves immutable port 4181. The existing breeder fixture begins with two prepared adults on original seed-179 terrain and uses the normal Breed Nearby Pair control. Native simulation produced one original sized owned calf from that same parent pair. With the calf's prepared care counters, native simulation saved 14,999 milliseconds of maturation, reopened the same calf and completed its full adult body. The cold adult, original roster ownership and terrain matched exactly.

The independent installed option completes the original 90-second attended birth, cold-reopens that same calf, prepares its initial care counters, saves partial maturation through normal Survival and cold-reopens the same adult. Exact historical terrain, body, ownership and the last committed disconnected roster remain required. The naturally connected care circuit and the installed maturation outcome remain open.

```sh
node tools/world-ascension/audit-stock-livestock-maturation.mjs /tmp/mythwrought-stock-cow-maturation-native.json
NODE_PATH=/workspace/scratch/mythwrought-tools/node_modules \
  CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium \
  VEILREACH_ORIGIN=http://127.0.0.1:4181/ \
  GESTATION_REPORT=/tmp/mythwrought-stock-cow-maturation-installed.json \
  node tests/livestock-gestation-browser.mjs --prepared-care-maturation
```
