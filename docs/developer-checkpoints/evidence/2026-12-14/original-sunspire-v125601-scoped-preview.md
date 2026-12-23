# Original Sunspire scoped installed preview

This private preview uses exact v1256 product `3e327015be08f34667c54d6f7bd3f36ec4cd4e6e` and the Sunspire teacher integration at `3c18f59d17d58d37d10892828628812e5ae34dc5`. The original authenticated school is `r4:schoolhouse:desert:large:01` at version `7bf9c28bdcab8aeb0696f8afd35dff5380f814b77bc45ea9b86b7ab1d90d7b6d`. The loopback Alpha preview serves that payload only for its two exact seed, site, placement and paving receipt pairs. The preview uses the stock workday, the stock Survival movement and save controls, and a read-only probe of the actual grounded classroom visit. Sunspire has no new quest, reward or production approval in this candidate.

The base manifest SHA-256 is `b71b71757e27580d3a3f0ce61e83740f87dff88984edde166a1c05ebad4da255`. Private `20261214-v125601` and release `20261214-sunspire-private-rc1` use manifest SHA-256 `8a5a7b9cc8009c975279c82a06cef10346c8e5bde708dc55b59d97d6144eea9b` and 1,493 cache assets. The build compared 202 production catalog and associated asset digests, including all 196 original selection geometries. The 196 production approvals remained exact, and Sunspire remains ineligible for production City selection. No whole settlement is qualified by this packet.

| Original v120 City | Facing | Placement SHA-256 | Paving SHA-256 | Native exterior-to-classroom course |
| --- | --- | --- | --- | --- |
| Sungate, seed 1467945716 region [3,-1] | North | `1d7faeae4e6f7581dd4f3c1f59dd1bb76e9d74d44f0c99f316a05b2d462e092b` | `37a9b0cd808457a323b973bc50773d2d5733fe9ed220ad763c5d241c2fb60cd5` | 43 positions, 602 / 641 frames |
| Duneward, seed 1417612859 region [0,-4] | South | `afd6181f6e1b16c0e8d828ee5072ab3b88d499c92b1800b6b50b172ccb30fcb3` | `fa2ef4fa4a90c4c77d134c9523b65670ae824df837b97923cfcae46c89f47056` | 43 positions, 602 / 696 frames |

Each exact placement retains its previous native bytes. The existing City road writer verifies six cobbles independently per site. The native approach proof uses the original supported doorway then the original teacher-area route into the classroom, in both directions. The first native harness invocation incorrectly checked for an `ok` field on the existing route object and stopped before paving. The corrected runner checks both native direction results. The first manifest staging assertion assumed every production payload lived under the ordinary catalog directory. The corrected verifier checks all pinned geometry locations. [Exact paired native inputs](original-sunspire-v125601-scoped-stages.json.gz) ? [Prior native placement and workday scope](original-sunspire-school-1287-native.md)

## Replay

Use Node, Playwright `1.58.2`, and the installed Chromium executable from the existing [browser setup](../../../CROSS_CODEX_CONTINUITY.md#shared-tool-setup). Set `$builder` to the clean Builder checkout pinned at `adcdef7351e4c18a0129c50624cad4f7889e828b` and `$base` to an exact materialized v1256 shell matching the base manifest above. The preview maker verifies the base shell before copying files. Run from this checkout with a fresh temporary directory.

```powershell
$scope = Join-Path $env:TEMP ('mw-sunspire-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $scope | Out-Null
$fixture = Join-Path $scope 'native.json'
$preview = Join-Path $scope 'candidate'
node tools/civilization/audit-sunspire-scoped-stages.mjs $builder $fixture
node tools/civilization/stage-sunspire-private-preview.mjs $base $preview $fixture
$launcher = Join-Path (Get-Location) 'tools/devkit/preview.mjs'
# Start in a separate terminal whose current directory is $preview.
node $launcher 4227
```

With the preview responding on port `4227`, run the browser check from this checkout. The archived exact fixture also works as input. The expected raw fixture hash is `2d5ae89866b1a45cb011f0588f77d4a8d524516fb100dff946bdef88d1977d4d`.

```powershell
$env:VEILREACH_ORIGIN='http://127.0.0.1:4227/'
$env:SUNSPIRE_MANIFEST_SHA256='8a5a7b9cc8009c975279c82a06cef10346c8e5bde708dc55b59d97d6144eea9b'
node tests/civ-sunspire-school-browser.mjs $fixture 1467945716 (Join-Path $scope 'north-profile') (Join-Path $scope 'north.json')
node tests/civ-sunspire-school-browser.mjs $fixture 1417612859 (Join-Path $scope 'south-profile') (Join-Path $scope 'south.json')
```

The online installation uses a fresh profile and then disconnects before mounting the reviewed receipt pair. The runner stages only the initial grounded exterior stance before walking the original course with stock input. Cold verification closes Chromium and opens the same profile with networking disabled. The second staged stance is the original classroom so its recovered teacher can serve the player when the normal world respawns elsewhere.

## First installed north placement

Sungate passed its first installed Chromium run in 95.569 seconds with Chrome `159.0.8154.58`, Playwright `1.58.2` and Node `26.15.0`. The stock battery preset and 844 by 390 CSS viewport are the scope of the Survival test. The player passed 42 grounded stops to the original classroom. The existing teacher completed the actual classroom and teacher-area shifts. Its grounded service returned point `[2501,12,-232]`, and stock settings Save wrote its one existing-model citizen registration and current workday. The first Chromium process closed, and the disconnected replacement reopened the exact placement and road ledgers, teacher registration, schedule and construction. The restored teacher served the classroom again. The run recorded zero page errors or GPU upload faults. [Raw north installed and cold report](original-sunspire-v125601-north-stock-cold.json.gz), uncompressed SHA-256 `895d5a1be30870390b30d21c8abc039020f05dedf338ccd228f9b7968b0d6b18`.

## Independent installed south placement

Duneward passed its first installed Chromium run in 97.516 seconds on the same immutable preview, with a separate fresh profile. The player passed 42 grounded stops and the staffed classroom observation returned point `[633,13,-2672]`. The teacher returned to the authored preparation room and the stock Save wrote its distinct site-bound registration and schedule. After closing Chromium, the same profile reopened disconnected with exact placement, paving, workday, registration and construction bytes. The teacher resumed the original schedule and served the grounded classroom again. The run recorded zero page errors or GPU upload faults. Both stock runs used the mobile Chromium viewport and scoped staged starts. Exact visual review and production admission remain pending. [Raw south installed and cold report](original-sunspire-v125601-south-stock-cold.json.gz), uncompressed SHA-256 `03fdafa03d36a49961aef5df537ac88d5a78ec0d7ae818065b54e5a133c83557`.
