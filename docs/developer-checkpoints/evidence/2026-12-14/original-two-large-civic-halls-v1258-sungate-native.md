# Original large Desert civic hall terrain in Sungate

One read-only native batch reopened authenticated Sungate v120 seed `1467945716`, region `[3,-1]`, from the original Oasiscourt before-image. It read both exact Builder versions once from the pinned archive. Each original was surveyed through its own placement contract, foundation and section checks. The two originals shared one established terrain scan. The existing save remained exact. [Original before-image](original-large-desert-hearth-1467945716-city.r1-farm-barn-desert-large-001.stage-pair.json.gz)

| Original City hall | Native poses | Terrain foundation/surface refusals | Pack 3 section refusals | Mounted |
| --- | ---: | ---: | ---: | ---: |
| `r4:civic-hall:desert:large:01` | 18,416 | 11,638 | 6,778 | 0 |
| `r4:civic-hall:desert:large:02` | 17,396 | 17,369 | 27 | 0 |

The whole native batch took 40.919 seconds, including 6.114 seconds to reopen the source image. The numbers identify the first refusal of each exact pose. The first hall exhausted the tested fitting terrain on Pack 3. The second has few terrain-compatible poses, and all 27 refused a section. A different lawful site may offer different elevation and section alignments. These counts give no workday, optics or production admission.

The same runner can verify reusable Civic Hall staffing when a plot actually mounts. It reads the exact furnishing and stone support through the existing civic workday owner, then physically traverses the municipal records and council route both directions with the shared clerk body. This workday branch was not reached in either case.

```powershell
$pair = 'docs/developer-checkpoints/evidence/2026-12-14/original-large-desert-hearth-1467945716-city.r1-farm-barn-desert-large-001.stage-pair.json.gz'
node tools/civilization/audit-original-city-service-terrain.mjs $builder $freshReport 1467945716 mythwrought-world-ascension-v120 '3,-1' "--source-stage=$pair" --wide-city-survey --civic-course r4:civic-hall:desert:large:01 r4:civic-hall:desert:large:02
```

The native result's uncompressed SHA-256 is `e3b05da7cc31321e8fefc608dec6a3dd50f1606c5d9e216349afb58974156f9d`. [Raw native archive](original-two-large-civic-halls-v1258-sungate-native.json.gz)
