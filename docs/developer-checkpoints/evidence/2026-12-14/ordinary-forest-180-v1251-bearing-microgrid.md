# Exact Forest plot-bearing microgrid

The same admitted v120 seed 180 source produced both the [initial five-lot layout](ordinary-forest-180-v1251-nearby-clearing-layout-refusal.json) and the [wider six-lot layout](ordinary-forest-180-v1251-wider-district-population-layout-refusal.json). This native diagnostic inspected 125 turn-zero poses across five windows around their original house and barn coordinates, reusing 3,946 column reads. The production metadata independently authenticated all four source versions and their complete rectangular authored foundation contacts. Each version has a one-cell setback. No original geometry was read or fitted and the native source and mounted save remained identical.

| Exact approved source and native window | Poses with unavailable bearing | Setback only |
| --- | ---: | ---: |
| Small house 001 around [-1925, 13, 994] | 18 | 7 |
| Small barn 001 around [-2058, 11, 958] | 14 | 5 |
| Small house 003 around [-1914, 14, 1081] | 8 | 0 |
| Medium house 002 around [-1917, 13, 856] | 4 | 1 |
| Medium house 002 around small house 003's window | 8 | 0 |

Thirteen poses had all unavailable columns outside the original footprint. The other 39 rejected bearing at one or more authored foundation cells. All observed missing columns had unavailable native bearing on the correct biome. The sampled bearing probe found zero water or protected-envelope misses. This scope does not prove a margin-only pose has the required vertical clearance, navigation, footing support or renderer capacity. It cannot establish the cause distribution beyond the measured sample.

The [raw microgrid](ordinary-forest-180-v1251-bearing-microgrid.json.gz) has uncompressed SHA-256 `5c399129a5e3582703a86b37556c0b1b64546e7c36294e6df6d492516606debb`. The corrected run took 20.906 seconds. The first diagnostic setup stopped before opening a world because it expected the Surveyed Frontier request generator v56 in place of the actual v120 Rotated Stairs source. The reproduction command verifies the exact world profile and source report digests.

```powershell
$forestEvidence = 'docs/developer-checkpoints/evidence/2026-12-14'
node --max-old-space-size=512 tools/civilization/audit-forest-setback-bearing.mjs "$forestEvidence/ordinary-forest-180-v1251-nearby-clearing-layout-refusal.json" "$forestEvidence/ordinary-forest-180-v1251-wider-district-population-layout-refusal.json" FRESH_OUTPUT
```

This measurement changes neither the natural-bearing contract nor production eligibility.
