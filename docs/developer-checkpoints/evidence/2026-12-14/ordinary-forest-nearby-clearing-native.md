# Forest Village nearby clearing discovery

The native Forest Village survey gained two usable site shortlists on the exact v120 Rotated Stairs generator selected through the stock Surveyed Frontier request and its existing fallback. Both regional anchors and all existing alternates refused before the change. The extra native survey keeps the seeded class and signed region, tests up to eight centers 24 metres from the anchor, and uses the unchanged 25-column biome, bearing, relief and protection checks. The primary-only survey remains available and the procedural placement attempt count stays three.

| Native v120 seed | Region | Existing procedural candidates | Added procedural candidate |
| --- | --- | ---: | --- |
| -1928978366 | [0, -3] | 0 | `civ:surface-v1:-1928978366:0:-3`, [321, 10, -1860] |
| 180 | [-3, 1] | 0 | `civ:surface-v1:180:-3:1`, [-1907, 12, 1068] |

The baseline and changed site modules ran against the same admitted native world in each comparison. Full ordered records matched for all 16 previously usable v120 regions observed across seeds -1928978366, 180, -1763390187 and 1518278573. The original Connected Galleries profile independently returned the same two new centers and retained all 31 observed earlier usable region rosters across those four seeds and 27070. The preliminary Veilreach V2 bearing scout was outside the production Civilization profile and receives no progress credit.

Reproduce the two v120 rows using the existing distribution runner. Run the same commands at the baseline and changed implementations. The paired baseline file is `src/civilization/site-discovery.mjs` at `17e642e79a2ab7cc57d1c1875419daceb60fe40a` (blob `9851a8d7`). The input terrain uses the normal candidate-world admission, with in-memory save and lock services and no optional databases.

```powershell
node tools/civilization/audit-site-distribution.mjs --surveyed-frontier --seed=-1928978366 --region-center=0,-3 --radius=0 --class=village --biome=enchanted-forest
node tools/civilization/audit-site-distribution.mjs --surveyed-frontier --seed=180 --region-center=-3,1 --radius=0 --class=village --biome=enchanted-forest
node --test --test-concurrency=1 tests/civ-forest-near-clearing-site.test.mjs tests/civ-site-survey.test.mjs
```

The first focused suite execution found that the protected-cave fixture used a Map key in place of the stock three-coordinate getter. The corrected fixture verifies the same refusal as production. The final focused and existing survey suite passed all 13 tests in 22.225 seconds. The paired site scan compared availability and ordering. It did not benchmark runtime speed.

The first downstream check is the native production layout of seed -1928978366, region [0, -3]. Use a fresh output path with the exact active implementation.

```powershell
node tools/civilization/audit-ordinary-village-cohort.mjs FRESH_OUTPUT enchanted-forest 1 0 --production --seed=-1928978366 --region=0,-3
```

This record covers site discovery. Layout, materialization, services, installed or offline gameplay, device verification and settlement acceptance are separate work.
