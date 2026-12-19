# Original Sunspire schoolhouse native City placement

Checkpoint `dfb2723571317a5e26d8184c2aa5cdbe618db8f5` and its implementation `05a2a8fd919728b9836d3fdfa91012d665b4e196` supplied the runtime. The pinned Builder tree `37724a4ae58188243c8482dc97f36ba1cdc39b37` contains Sunspire Open-Sky Mosaic School, original `r4:schoolhouse:desert:large:01`, in `src/building-pool/roadmap-4b/m3-schoolhouses-first5.mjs` at blob `ea652d538a7f22e4ba23d4b5563c260e093018c5`. Its original 630,044-byte payload SHA-256 is `7bf9c28bdcab8aeb0696f8afd35dff5380f814b77bc45ea9b86b7ab1d90d7b6d`. [Exact authenticated Builder transfer](original-sunspire-school-1287-blueprint.json.gz)

Native seed `1467945716`, profile `mythwrought-world-ascension-v120`, and ordinary Desert City region `[3,-1]` accepted the north-facing original at `[2488,10,-249]` with 2,832 foundation cells and the original entrance at `[2514,12,-248]`. The construction writer and cold native readback recovered 39 fixtures and verified the entrance route to each of six original rooms in both directions. The original teacher area to classroom ran 33 positions with the shared school citizen body in 1,050 ticks each way. The native player ran 30 authored navigation positions between the classroom and shared-study room in 411 frames each way. The source save stayed byte-identical. [Raw native report](original-sunspire-school-1287-native.json.gz) · [Exact cold construction stage](original-sunspire-school-1287-stage.json.gz)

The 53.248-second qualification included 6.476 seconds for world setup, one authenticated geometry transfer and zero archive geometry reads. The survey checked 3,485 poses at 16 centers and rejected 3,476 through the existing exact bearing index. Three later poses had no connected approach. The first cold mounted candidate passed. The first uncached process was stopped while loading the historical aggregate Builder modules after 103.172 process CPU seconds, before any placement result. Evaluating the original Sunspire plan and unchanged compiler body against the pinned schema produced the exact full payload hash in 0.389 seconds. The production runner authenticated that transfer using its standard byte check. The two paths did not finish an equivalent workload, so they provide no end-to-end speed comparison.

The normal Desert City staff path binds Sunspire to the existing teacher registration and workday after a matching placement and paving receipt, exact City source version, and a native-qualified facing. It checks all six original room floors and all 39 authored fitting identities, orientations and variants. The station is the original classroom. The accepted Saffrongate school retains its astronomy lesson and Journal scope. Sunspire contributes a grounded teacher visit under its own site identity. Installed teacher and player controls, exact visual review and production admission remain pending.

`node --test tests/civ-sunspire-school.test.mjs` reopened both exact native stages and verified the original teacher and shared-study courses, rejection of an unqualified orientation or different version, and suspension and recovery of the exact fitting policy after genuine floor and furnishing mutations. The production catalog and settlement composition controls also passed 18 tests.

## Independent Desert City

The same original passed on seed `1417612859`, profile `mythwrought-world-ascension-v120`, region `[0,-4]`. It faced south at `[592,11,-2703]` with turn 2, 2,943 foundation cells and the original entrance at `[620,13,-2656]`. The cold draft recovered the same 39 fixtures and all six independently mounted room routes. The teacher replay reached all 33 positions in 1,050 ticks each way. The native player reached all 30 classroom and shared-study positions in 411 frames each way. The area used the same original plan and the original source save stayed byte-identical. [Independent raw report](original-sunspire-school-1287-independent-native.json.gz) and [independent cold construction stage](original-sunspire-school-1287-independent-stage.json.gz).

The independent qualification took 70.725 seconds including 8.156 seconds for world setup, one exact transfer and zero archive geometry reads. It evaluated 17,559 poses at 16 centers. The bearing index rejected 17,547 cases, eight poses failed the road check, and three had no connected approach. The first mounted candidate passed. Reuse the command below with seed `1417612859`, region `0,-4` and a fresh output path. Its report SHA-256 is `7af7d7d3b54c21bbdfec6e95c0bc7e5a317b8369aa8576a30629e522976bb28f`. Its stage SHA-256 is `afd6181f6e1b16c0e8d828ee5072ab3b88d499c92b1800b6b50b172ccb30fcb3`.

## Other pending original Desert schoolhouses

| Original suffix | Source version prefix | Individual evidence |
| --- | --- | --- |
| `large:02` | `750b4d92` | Pinned source loaded. Its 89 by 85 footprint has 5,713 authored foundation columns. City placement and courses are open. |
| `large:03` | `b7c19e11` | Frozen census recorded 7,523 foundation columns across the original 101 by 95 footprint. City placement and courses are open. |
| `large:04` | `19b48856` | Frozen census recorded 3,631 foundation columns across the original 99 by 77 cartography college footprint. City placement and courses are open. |
| `medium:02` | `12bb9525` | Earlier 13,724-pose same-City screen refused 2,165 surface rises, 2,645 foundation depths and 8,914 natural surfaces. |
| `medium:03` | `45eaef7d` | Earlier 1,156-pose same-City screen refused 20 foundation depths and 1,136 natural surfaces. |
| `medium:04` | `bed019d5` | Earlier same-City screen found zero eligible centers. |

The three historical terrain outcomes are specific to seed `1467945716`, City `[3,-1]`, and their exact source versions. Their uncompressed report SHA-256 is `806225fecc51bf9eecb2904fe5a276eedc547b25a3eab7c452075dcfda2ee775`. [Prior native City survey](original-seven-desert-institutions-1263-natural-city-native.json.gz) · [Frozen architecture census](original-building-architecture-3030-v1200-native.json.gz)

## Reproduce from a clean checkout

Use Node and a clean Builder checkout at `adcdef7351e4c18a0129c50624cad4f7889e828b`. From the Alpha repository root, set `$builder` to that checkout and run the existing City runner with a fresh transfer and evidence directory. The transfer keeps the original version as its portable filename. The runner recalculates its full SHA-256 and reads the pinned original source identity before mounting.

```powershell
$scratch = Join-Path $env:TEMP ('sunspire-original-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $scratch | Out-Null
$version = '7bf9c28bdcab8aeb0696f8afd35dff5380f814b77bc45ea9b86b7ab1d90d7b6d'
Copy-Item docs/developer-checkpoints/evidence/2026-12-14/original-sunspire-school-1287-blueprint.json.gz (Join-Path $scratch ($version + '.json.gz'))
node tools/civilization/audit-original-city-service-terrain.mjs $builder (Join-Path $scratch 'native.json') 1467945716 mythwrought-world-ascension-v120 '3,-1' --wide-city-survey --school-courses "--geometry-directory=$scratch" r4:schoolhouse:desert:large:01
```

The uncompressed native report SHA-256 is `26480c42aa876f792f194341d8fc07ad4820601d94ef962a5b870deefea420e1`. The uncompressed cold construction stage SHA-256 is `1d7faeae4e6f7581dd4f3c1f59dd1bb76e9d74d44f0c99f316a05b2d462e092b`.
