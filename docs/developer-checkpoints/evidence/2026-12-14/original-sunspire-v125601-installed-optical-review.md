# Original Sunspire installed optical evidence

The captures use the same private `20261214-v125601` shell, release `20261214-sunspire-private-rc1` and manifest `8a5a7b9cc8009c975279c82a06cef10346c8e5bde708dc55b59d97d6144eea9b` as the two exact installed teacher and cold workday passes. Sunspire is original `r4:schoolhouse:desert:large:01`, source version `7bf9c28bdcab8aeb0696f8afd35dff5380f814b77bc45ea9b86b7ab1d90d7b6d`. The two native placement and paving receipts stayed exact. The unchanged 196 production approvals and private scope carry forward from that qualification. [Installed teacher and cold evidence](original-sunspire-v125601-scoped-preview.md).

The native optical replay verified 7,172 authored original cells per site, including 37 windows and both original furnishings with exact material, orientation and variant. It reopened both exact pairs, checked their four open door cells and six limestone cobbles independently, and checked grounded standing and original first-hit rays for each of nine views. The first successful plan reproduced byte for byte in 13.007 seconds at SHA-256 `3f5ae22a5e05ebe319858006ee2e655103586b14081b46fd614a31816e1a11dc`. The first north renderer capture showed the rear facade reached the image edge because the projection used the full viewport aspect. Grounded optics on the real 596 by 369 WebGL framebuffer changed only the rear viewpoint at each site. The eight other stances, aims and ray results matched. The corrected native replay took 15.651 seconds and saw five rear source markers independently per site. Its SHA-256 is `a5b31f8914fa16dd05c233e225ca2ba095918c089773dfe9d14e9def11e52cf3`. [Initial native plan](original-sunspire-v125601-native-optical-plan.json.gz) and [actual framebuffer plan](original-sunspire-v125601-native-optical-framebuffer-plan.json.gz).

Each run began with a separate copy of the exact closed Chromium profile. The runner authenticated the source profile's Local Storage and IndexedDB byte hashes before and after. It checked the exact placement and paving, saved terrain, worker registration and valid original workday on the copy. The actual stock Advanced menu selected noon and balanced rendering on the copy. All pictures use 932 by 430 mobile Chromium screenshot pixels and the original 596 by 369 3D framebuffer. Every view confirmed settled, grounded Survival, positive rendered geometry, clear daylight, zero pending chunks, zero WebGL errors and zero upload faults. The actual preserved classroom schedule and grounded teacher-area shift were observed independently in both worlds, and the clone's schedule bytes stayed exact during capture. Game terrain and receipts also stayed exact. Individual visual review and production admission remain pending.

| View | Sungate, original north placement | Duneward, original south placement |
| --- | --- | --- |
| Front | [Front](sunspire-v125601-optics-north-first/front.png) | [Front](sunspire-v125601-optics-south-first/front.png) |
| Rear | [Corrected rear](sunspire-v125601-optics-north-rear-supplement/rear.png) | [Rear](sunspire-v125601-optics-south-first/rear.png) |
| Entrance threshold | [Threshold](sunspire-v125601-optics-north-first/entrance-threshold.png) | [Threshold](sunspire-v125601-optics-south-first/entrance-threshold.png) |
| Paved access | [Paving](sunspire-v125601-optics-north-first/paved-access.png) | [Paving](sunspire-v125601-optics-south-first/paved-access.png) |
| Classroom | [Classroom](sunspire-v125601-optics-north-first/classroom.png) | [Classroom](sunspire-v125601-optics-south-first/classroom.png) |
| Teacher area | [Teacher area](sunspire-v125601-optics-north-first/teacher-area.png) | [Teacher area](sunspire-v125601-optics-south-first/teacher-area.png) |
| Shared study | [Shared study](sunspire-v125601-optics-north-first/shared-study.png) | [Shared study](sunspire-v125601-optics-south-first/shared-study.png) |
| Original visitor bench | [Bench](sunspire-v125601-optics-north-first/visitor-bench.png) | [Bench](sunspire-v125601-optics-south-first/visitor-bench.png) |
| Original work table | [Table](sunspire-v125601-optics-north-first/work-table.png) | [Table](sunspire-v125601-optics-south-first/work-table.png) |

The nine first north images took 42.131 seconds. The uncompressed report SHA-256 is `fae196add14b564202a8b75d88cbb2ea82fcdda18befcaa859d7a4273ccb8846`. The corrected rear alone took 15.453 seconds. Its uncompressed report SHA-256 is `92b419dba4ceb512c7e651ec7556183868b22c2e7874cd282cd4ae14a97ac6e7`. The original rear image and report remain available. [North first report](sunspire-v125601-optics-north-first/capture-report.json.gz), [original closer rear](sunspire-v125601-optics-north-first/rear.png), and [north rear supplement](sunspire-v125601-optics-north-rear-supplement/capture-report.json.gz).

The nine first south images took 43.420 seconds. Their uncompressed report SHA-256 is `86db6addd2e2810eb22eb1ecc48885837caac4a7e3dc053ee93783449f519633`. [South first report](sunspire-v125601-optics-south-first/capture-report.json.gz).

The first north invocation stopped before Chrome when Node rejected copying onto an existing empty temporary directory. The existing no-overwrite guard succeeded with a fresh child directory. The first actual browser reopened the exact person, placement and construction, then refused the older pre-cold workday comparison. The closed profile carried the exact terminal classroom pose from the prior cold report. The correction validates that exact terminal pose in the original workday owner, scoped checksum, teacher identity, shift and route instead of substituting a saved checkpoint. No pictures were taken in either refused attempt. [Prelaunch refusal](original-sunspire-v125601-north-optical-prelaunch-refusal.json) and [first actual closed-checkpoint refusal](original-sunspire-v125601-north-optical-closed-checkpoint-refusal.json).

## Replay from the exact profiles

Use the private preview and prior completed profile from the [installed scope](original-sunspire-v125601-scoped-preview.md#replay). Keep the original preview origin so the installed worker can be used disconnected. Close the source profile. The optical runner clones it automatically in a unique temporary directory. If the closed profile is unavailable, regenerate it with the original installed scope first. With the preview serving port `4227`, use these commands from the repository root with fresh report and picture paths. Omit the optional final view argument to capture all nine. The released originals above retain the exact manifests and source hashes independent of any local browser profile.

```powershell
$evidence = 'docs/developer-checkpoints/evidence/2026-12-14'
$fixture = Join-Path $evidence 'original-sunspire-v125601-scoped-stages.json.gz'
$plan = Join-Path $evidence 'original-sunspire-v125601-native-optical-framebuffer-plan.json.gz'
node tools/civilization/audit-sunspire-optical-views.mjs (Join-Path $env:TEMP ('sunspire-optics-native-' + [guid]::NewGuid() + '.json.gz'))
$env:VEILREACH_ORIGIN='http://127.0.0.1:4227/'
$env:SUNSPIRE_MANIFEST_SHA256='8a5a7b9cc8009c975279c82a06cef10346c8e5bde708dc55b59d97d6144eea9b'
node tests/civ-sunspire-school-browser.mjs $fixture 1467945716 $northClosedProfile $northReport $northPictures
node tests/civ-sunspire-school-browser.mjs $fixture 1417612859 $southClosedProfile $southReport $southPictures
node tests/civ-sunspire-school-browser.mjs $fixture 1467945716 $northClosedProfile $rearReport $rearPictures rear
```
