# Honeygrain B activation handoff

**Use the existing SlateWatch first-shift guard.** WorkdayB alone does not include it. Registration at cycle zero with an absent actor, a null actor or a distant projection gives no credit. The first unavailable sample starts a 15,000 ms monotonic interval. A still-unavailable sample at the boundary refuses with worker-unavailable. A stalled browser read has a separate 12 s ceiling. No second duty timer is needed.

## Why this plot cannot work

For the registered turn-zero Honeygrain source, the oven start is [55,2,40] and the customer tile is [10,2,21] in plot coordinates. Root's origin [-396,8,1115] puts the worker at [-340.5,10,1155.5], in chunk -22,72. The reported customer [-385.430107,10.0015356,1136.5] floors to [-386,10,1136]. Both that tile and the required step aside are in -25,71. The 5 by 5 surface window extends east only to -23. Even before any roof or visibility decisions, the oven is outside it.

The saved-stage collision inspection in src/civilization/desert-village-workplaces.mjs uses an all-resident query. Its registration uses route[0] as home and supplies neither firstWorkdayAtWorkplace nor offscreen continuation. In src/mobs/live-game.mjs an unresident workday.start prevents the first spawn. The actual mob query in src/main.mjs uses resident chunk keys. The source window comes from src/depth.mjs, src/voxel.mjs and src/world-height-stream.mjs. Waiting longer on this tile does not change the outer radius. Visiting the oven once would still leave the return and refill uncovered.

For this source, turn and height, retain only native candidates with ((originX % 16) + 16) % 16 in {6,7,8} for further evaluation. The program computes this from stock coordinates and window rules. It does not hardcode residues. Never shift an existing pair or authorize a site from this screen. Use another independently qualified native placement and an empty profile.

## Integration

1. Apply 01-native.patch alone for the standalone diagnostic. It adds one developer module. It applies independently of the launcher. Run the command below with the exact native report. Exit 2 means choose another candidate. Exit 0 only permits continued checks. Malformed or mismatched inputs fail.
2. For early rejection in an existing native candidate loop call bakeryRouteWindow(plot) on an exact source plot before generation. This tests the fixed home only. Call bakeryRouteWindow(plot, mounted) on the actual fitted workplace after paving. The second form checks the swept worker body, support and both prescribed customer tiles. No world regeneration is needed. The screen only excludes impossible surface keys. Upper owners, renderer eviction and pending meshes still require live checks.
3. Apply 02-after-SlateWatch.patch after 01 and the existing WorkdayB + SlateWatch launcher. This wires the mounted check into the normal runner and its --preflight path before profile creation. It augments SlateWatch's existing pre-confirmation read for each trade. An absent or replaced worker, wrong cycle, ungrounded station, lost lease, injury, closed service or missing or pending route owner stops before the click. A transient pending mesh at confirmation can conservatively reject the candidate. There is no extra wait, gameplay or ledger mutation. This patch changes the launcher digest. Follow Root's existing exact historical runner handling. There are no verifier changes here.

```sh
node tools/civilization/bakery-route-window.mjs "$NATIVE_REPORT"
node --test tests/bakery-route-window.test.mjs tests/bakery-duty-watch.test.mjs tests/prestige-shop-survival.test.mjs
node "$KIT/stock-activation.mjs"
```

KIT is the extracted HoneyWindow directory. Run from the patched checkout. The last two commands require SlateWatch and the archived Honeygrain and Slatecrust evidence directories. The two patches were checked together on b173b53e84e4ecca07b881b0a9571a2eaa589de5 with the prior WorkdayB and incremental SlateWatch patches. Root's published checkout was not modified.

## Controls

- The exact home-only screen refused in 2.15 ms after module imports. The 16 X phases took 2.69 ms together in one local run. Root supplied the terminal observations. The raw B pair was unavailable.
- Two isolated stock live mob sessions used flat collision fixtures, stock surface planning and real elapsed time. The B fixture had no actor on 139 of 139 reads and unchanged SlateWatch refused after 15.077 s of continuous absence. The seed 24198 layout had a grounded moving actor on all 139 reads. Neither session attempted commerce. Initial actor registration, customer, zero-cycle reader and lease are component inputs.
- The archived Honeygrain native report fits both stops including its outer-ring home. The prior site was read only. No installed site was relaunched. The new tests and existing duty and survival tests passed together, 21 total. Browser callback tests are controlled inputs only. There is no installed B pass or measured end-to-end savings claim.
