# Second new Forest Village clearing native layout

The admitted v120 seed 180, region [-3, 1], found its natural center [-1907, 12, 1068] with 19 bearing columns, relief six and zero water samples. The native production layout proposed five of eight required original buildings and two of eight required residents. Its strongest incomplete layout contained two original houses, a farm barn, a stable and a bathhouse. All required functions were represented. The output state was `incomplete-settlement`.

On isolated exact v1251 commit `c48d704e14dd4bc9404cfe22d24a57b615e33c79`, the process completed on the first attempt in 72.878 seconds. The native layout took 51.575 seconds. It used the existing 194-version production catalog, read 13 exact geometry payloads and recorded 403 searches, 588 centers and 31,575 poses across 28 versions. The [raw first report](ordinary-forest-180-v1251-nearby-clearing-layout-refusal.json) is 10,294 bytes, SHA-256 `3ee07718647c82bb83ed0d29d043a4476b72d6c4741077fe0b753e48185c74c7`.

```powershell
node tools/civilization/audit-ordinary-village-cohort.mjs FRESH_OUTPUT enchanted-forest 1 0 --production --seed=180 --region=-3,1 --generator=mythwrought-world-ascension-v120
```

The two natural layouts share the same physical limits. The [first native layout](ordinary-forest-neg1928978366-v1251-nearby-clearing-layout-refusal.json) used the same Civilization product inputs. The modified files between its source commit and the second run were release metadata and documentation.

| Native refusal | Forest -1928978366 [0,-3] | Forest 180 [-3,1] |
| --- | ---: | ---: |
| Plot surface | 18,150 | 26,093 |
| Pack 3 section budget | 2,955 | 4,143 |
| Foundation depth | 1,781 | 702 |
| Surface rise | 788 | 196 |
| Plot clearance | 265 | 242 |
| Road | 0 | 0 |

The authoritative bearing index requires the full rotated building rectangle and setback to stay above native, dry, same-biome bearing. Its plot-surface counter combines cross-biome ground, water and missing or protected bearing. The reports identify the physical gate and cannot attribute individual columns. The Pack 3 failures are separate and retain their own exact geometry limits. The separate Desert single-cell footing proposal concerns existing bearing contact below the allowed depth. It does not resolve the shared Forest plot-surface or Pack 3 results. Both Forest attempts remain outside the stock one-lot-short entrance-cut retry.

Seed 180 reached all required functions, has more placed lots, and has a known housing deficit. The existing wider Forest district and population-before-infill diagnostic can screen more signed-region lots using unchanged Building and terrain rules. This next scope is pending. No placements or acceptance credit come from either native refusal.
