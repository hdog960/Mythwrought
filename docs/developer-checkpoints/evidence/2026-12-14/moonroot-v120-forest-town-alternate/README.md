# Moonroot on the shortest surveyed v120 Forest Town candidate

Seed `167826651` has two recorded v120 Enchanted Forest Town surveys. The original center of `[-3,-4]` lies 3,261.7 horizontal blocks from the recorded stock spawn, compared with 3,745.9 blocks for `[3,-4]`. These are straight-line distances between surveyed points. Seed 2026 also has exact v120 Forest City terrain evidence at `[2,0]`. Reusing that City needs authenticated stored world bytes. [Original Forest Town surveys](../original-forest-markets-v120-native-terrain.json) · [Stock seed and spawn](../ordinary-world-underworld-adjacent-v1046-stock-installed.json) · [Original Forest City terrain](../original-forest-wall-2026-v120-strict-flat-terrain.json)

The native run authenticated the zero-edit world before-image `0eae6fcb25518b9d49e6a17e7f64495e1c4462dd5be2704e33de66a906a87059` from Alderlamps placement `356718e7c9d6d3c87bc82195b71a7829625c67b8a2052908aa65529e37b83bd4`. Independent Switchback and Screeledge archives contain the same before-image. The original Alderlamps receipt retains Forest Village region `[-1,-1]`. The Town check reopened the same seed and generation and preserved all native save bytes. [Alderlamps signed stage pair](../original-alderlamps-v120-independent-stage-pair.json.gz) · [Switchback control](../original-switchback-quarry-craggrove-independent-native-stage-pair.json.gz) · [Screeledge control](../screeledge-craggrove-v120-native/native-stage-pair.json.gz)

The stock reader with `cf70bc706ad89b8af4ef6ec8e3dc9215dc17858e` reproduced primary `[-1906,8,-2646]` and found two same-region Forest Town alternatives at `[-1906,8,-2766]` and `[-1906,5,-2526]`. The first alternate supplied 21 natural bearing samples at the site level. One bounded Moonroot window around that alternate read 2,209 bearing columns. All 49 north-facing origins failed the indexed plot-surface check before the original clearance and mounting gates. The original market still requires 1,295 bearing contacts. No workday was exercised on this terrain window. The distinct source-only screen at Y8 found 40 Pack 3 section refusals and nine Manual 1/4 section refusals. [First exact native result](moonroot-v120-alternate-first.json) · [Source-only before-image preflight](moonroot-v120-before-image-preflight.json)

The one preimage reopen and bounded terrain screen took 13.949 seconds with 292,347,904 bytes sampled process RSS. Four Forest site tests passed. The second discovered alternate retains its discovery evidence and awaits a Moonroot terrain screen. [Original bounded native workdays](../moonroot-ring-exchange-native-workdays/README.md)

Run from the repository root with the pinned Builder and a fresh report path.

```text
node tests/civ-moonroot-natural-forest-town.mjs <pinned-builder> <new-report.json> --v120-alternate --preflight
node --max-old-space-size=768 tests/civ-moonroot-natural-forest-town.mjs <pinned-builder> <new-report.json> --v120-alternate
```
