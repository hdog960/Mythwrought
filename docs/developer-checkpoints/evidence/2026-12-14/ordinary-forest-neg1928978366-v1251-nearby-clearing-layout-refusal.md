# First native layout at the new Forest Village site

The exact v120 region `civ:surface-v1:-1928978366:0:-3` reached placement from its new clearing [321, 10, -1860], with 20 bearing columns and an unchanged quota of seven original buildings. The full native production report returned `incomplete-settlement` with one plot. The best refused layout held the exact small Forest house `r1:house:enchanted-forest:small:001` at [331, 10, -1963], turn zero, with 29 foundations and one of eight required residents. Agriculture, rural production and local service remained absent.

Across 18 versions, the run recorded 161 searches, 347 candidate centers, 23,976 pose attempts and nine original geometry reads. Plot surface refused 18,150 attempts, foundation depth 1,781 and Pack 3 section budget 2,955. Clearance refused 265 attempts and surface rise 788. The report has no road or complete-layout refusal. The stock entrance-cut pilot needs a road refusal on a layout one building below its minimum. This site is six buildings short.

The isolated clean checkout was `841bdd4108ef3ea0dd8285f31ad396c3d889993d` with the current entrance policy, site discovery and exact 194-version production catalog. Native placement took 27.244 seconds and the full process took 39.818 seconds. The first result completed normally and had no retry. The original worktree remained clean, with the native runner using isolated in-memory world state. This scope is native only.

```powershell
node tools/civilization/audit-ordinary-village-cohort.mjs FRESH_OUTPUT enchanted-forest 1 0 --production --seed=-1928978366 --region=0,-3
```

The [raw first report](ordinary-forest-neg1928978366-v1251-nearby-clearing-layout-refusal.json) is 6,706 bytes, SHA-256 `2fc5e0ee5e14ca19c459af91ff4a4b76550f131446e4c929d05096a6109ef757`. Seed 180 region [-3, 1] is the separate discovered site pending a layout check.
