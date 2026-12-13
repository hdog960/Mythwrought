# Original natural cow Follow and Stay

Exact v928 `384d84bc5fa73fd4f12181cbdda725ed935b9b07` serves immutable port 4181. The existing seed 30248 v48 stock approach walked 18 positions from the actual spawn and found natural cow `mob-nc8-1` at its original `[8.5,7,−6.5]` habitat. Native Survival tamed and grazed the same cow. The first Follow attempt used the route with a full one-block drop and left the cow over eight blocks from the player. The separate supported same-level course passed eight Follow steps around the original pasture. The same cow moved 5.46 blocks with a maximum 0.0467-block measured frame movement. It held its exact original Stay position while the player walked away and back. Cold native reopen preserved the exact roster, care, terrain and Pack 2. Connected water and breeding remain separate.

The independent installed rehearsal uses the normal New World, tame, Graze, Follow and Stay controls, the native eight-step course and a disconnected cold reopen. The original pasture-only runner mode remains available. Installed Follow and Stay remain unverified.

```sh
evidence=docs/developer-checkpoints/evidence/2026-12-13
node tools/world-ascension/audit-natural-livestock-pasture.mjs /tmp/mythwrought-follow-native.json --follow-and-stay
NODE_PATH=/workspace/scratch/mythwrought-tools/node_modules \
  CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium \
  VEILREACH_ORIGIN=http://127.0.0.1:4181/ \
  ALPHA_LIVESTOCK_PASTURE="$evidence/v928-business-natural-cow-follow-native.json" \
  ALPHA_LIVESTOCK_PASTURE_REPORT=/tmp/mythwrought-follow-installed.json \
  node tests/ordinary-livestock-pasture-browser.mjs --follow-and-stay
```

The first installed replay walked all 18 stock spawn positions, used the original commands, and completed all eight Follow steps and the unchanged Stay position after leaving and returning. On reopening, the exact cow, ownership, order and every other roster field matched. The final normal writer had advanced pasture care from 113,844 to 113,758 milliseconds before the earlier test compared it with its pre-close snapshot. The retry opens the same-origin inert observer, reads the exact last save after normal game-page close, and then requires those exact roster bytes before the disconnected game simulation starts. The actual actor and care still have to recover exactly.
