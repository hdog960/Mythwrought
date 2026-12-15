# Brassfan reception on two ordinary Desert Village grounds

The original Brassfan Caravan Court Inn `r1:inn:desert:small:004` retains frozen version `862051aa1c7d94e58916dc48caedacea4254907f02fcb3da9010d9e6c13d162d` and its approved west-facing turn 3. Both native runs reopened an authenticated `mythwrought-world-ascension-v120` before-image, discovered the ordinary Village through the existing site owner and surveyed a 128-cell window. Each used the native placement writer, the exact original foundation contract and an exterior cobble branch verified by the ordinary road owner. Each found three unconnected candidates before the accepted one. Neither source save changed.

| Ground | Exact origin | Foundation cells | Cobble changes | Native elapsed | Evidence |
| --- | --- | ---: | ---: | ---: | --- |
| Ochrehollow, seed 1467945716, region `[-2,3]` | `[-1246,12,2740]` | 2,207 | 5 | 16.434 s | [Native](original-brassfan-v1256-ochrehollow-native.json.gz) · [Stage pair](original-brassfan-v1256-ochrehollow-stage-pair.json.gz) |
| Copperfold, seed 1417612859, region `[1,5]` | `[1193,10,4257]` | 1,394 | 11 | 16.771 s | [Native](original-brassfan-v1256-copperfold-native.json.gz) · [Stage pair](original-brassfan-v1256-copperfold-stage-pair.json.gz) |

Both exact native mounts checked the original worktable, both open door leaves and the original 22-position workday. The employee walked 564 ticks outward and 562 returning. The player controller covered the same course in 252 and 253 frames. The original guest beds and their 37-, 38- and 44-position courses retained the prior native identities. The two short desk-local courses from v1196 still ran 32 ticks each way. Cold envelope parsing verified that each paving stage consumed the exact construction stage's staged image.

These are scoped native placements on real Village terrain. Existing house lots and services were absent from the before-images during the isolated inn placement. Ordinary whole-layout integration, paid service under the v120 owner, fresh stock and offline evidence, current visual approval and production catalog admission remain open. The [prior reviewed v55 proof](original-brassfan-shared-reception-native.md) retains its own exact scope.

Run from the receiving checkout with the frozen Builder at `adcdef7351e4c18a0129c50624cad4f7889e828b` and a fresh output path. The second command read one archive transfer from the existing v55 geometry and verified its exact uncompressed source hash. The two timings carry different terrain inputs and do not measure a source-transfer speedup.

```powershell
$directory = 'docs/developer-checkpoints/evidence'
$hearths = "$directory/2026-12-14/mythwrought-v1196-original-inn-cohort-1-native.json.gz"
$source = 'r1:inn:desert:small:004'
node tools/civilization/audit-original-city-service-terrain.mjs $builder $ochrehollow 1467945716 mythwrought-world-ascension-v120 '-2,3' "--desert-services=$hearths" "--source-stage=$directory/2026-12-13/ordinary-desert-production-eight-stages.json.gz" --terrain-reach=128 --pave-hearth-workplaces $source
node tools/civilization/audit-original-city-service-terrain.mjs $builder $copperfold 1417612859 mythwrought-world-ascension-v120 '1,5' "--desert-services=$hearths" "--source-stage=$directory/2026-12-13/ordinary-desert-six-building-inn-stages.json.gz" --geometry-directory=assets/civilization/seed30231-v55-brassfan --terrain-reach=128 --pave-hearth-workplaces $source
```
