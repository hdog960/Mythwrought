# Native v928 natural livestock and pending installed replay

Runtime `384d84bc5fa73fd4f12181cbdda725ed935b9b07` supplies release `20261213-underworld-new-world-rc1`. The immutable v928 build serves 4181. Use the independently generated seed-30248 v48 open world. The exact native source uses the complete live population manager and original terrain, a 25-region surface footprint and one fixed day-phase observer. No animal is manually spawned. The spawn view reproduced the original adult cow at `[8.5,7,−6.5]` and observed a second adult. The west and south views each observed two grounded original adult cows and two original adult horses. The east and north results preserve their own bounded scope. Each run verified unchanged schema-1 terrain and Pack 2 bytes.

The route audit applied the stock player controller and original mounted scenery along all 49 grounded positions between the real spawn at `[0.5,6,0.5]` and the west observer at `[−47.5,6,0.5]`. Both native directions passed in 699 frames. Route and west native report reproduced byte for byte in this checkout. The stock installed runner verifies the same path using key input, observes the live natural populations, and cold verifies the terrain and historical save. The new installed run is unverified. In this scope no breeding, watering or pasture outcome is asserted.

Use fresh native report output paths.

```sh
node tools/world-ascension/audit-livestock-source-pairs.mjs /tmp/mythwrought-west-pairs.json 30248 -48 0
node tools/world-ascension/audit-livestock-source-walk.mjs /tmp/mythwrought-west-walk.json /tmp/mythwrought-west-pairs.json
```

Run Chromium with the exact installed v928 preview, pinned Playwright and a fresh output.

```sh
NODE_PATH=/workspace/scratch/mythwrought-tools/node_modules \
  CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium \
  VEILREACH_ORIGIN=http://127.0.0.1:4181/ \
  ALPHA_LIVESTOCK_ROUTE=docs/developer-checkpoints/evidence/2026-12-13/v928-business-natural-livestock/west-walk.json \
  ALPHA_LIVESTOCK_PAIR_REPORT=/tmp/mythwrought-v928-livestock-pairs-installed.json \
  node tests/ordinary-livestock-pairs-browser.mjs
```

Use ordinary Survival movement and no staged animals. Live roster serials may differ with actual streaming and simulation timing. Record each observed adult's original habitat and current state, and preserve any partial report before retrying. The separate connected pasture and water circuit, owned breeding from natural adults, and physical device coverage remain pending.
