# Wider native Forest Village district and housing diagnostic

Exact v1251 commit `c48d704e14dd4bc9404cfe22d24a57b615e33c79` tested the same admitted v120 Rotated Stairs seed 180, region [-3, 1], procedural class, 194 production-qualified versions and eight-building quota as the [first natural layout](ordinary-forest-180-v1251-nearby-clearing-layout-refusal.json). The existing wider signed-region district search and population-before-infill options increased the strongest draft from five to six lots and from two to four residents. Every required role remained present. The area still needs two more original buildings and four more residents. The wide run finished in `incomplete-settlement` with zero road refusals.

| Measured workload | First natural layout | Wider district and housing |
| --- | ---: | ---: |
| Native placement time | 51.575 s | 99.790 s |
| Total process time | 72.878 s | 122.850 s |
| Original geometry reads | 13 | 15 |
| Pose attempts | 31,575 | 49,012 |
| Plot-surface refusals | 26,093 | 37,791 |
| Pack 3 section refusals | 4,143 | 7,271 |
| Foundation-depth refusals | 702 | 2,167 |
| Clearance refusals | 242 | 233 |

The wider draft includes the exact medium house `r1:house:enchanted-forest:medium:002`, source `1c575dbba7cdeb2b28677d75ff7afbe9e3fc7b0381d0b6c27612fc94f29e1e08`, turn zero at [-1917, 13, 856]. The complete [first wider result](ordinary-forest-180-v1251-wider-district-population-layout-refusal.json) is 11,270 bytes, SHA-256 `34e0c49ebe1dcbae584ab131d31fdd1a33b4a9920331cfc74efdd36c84d68ae4`.

```powershell
node tools/civilization/audit-ordinary-village-cohort.mjs FRESH_OUTPUT enchanted-forest 1 0 --production --seed=180 --region=-3,1 --generator=mythwrought-world-ascension-v120 --forest-district-search --population-before-infill
```

The wider diagnostic did not materialize a settlement or qualify any new source. The stock one-lot-short entrance-cut authority remains outside the measured scope.
