# Breakwater Wash ordinary spawn approach

The native qualification uses canonical checkpoint `a59c6b8381e2d587e78d0b1951dadac505f6f010`, seed 27206, generator `mythwrought-world-ascension-v97-breakwater-wash` and original source `celestial-frontier-lattice-sound-v1`. It covers the dry approach from original spawn `[0.5,6,0.5]` to the original Lattice lift `[483.7,7,516.5]`. The route traverses 517 original positions each way through stock physics with the mounted environmental collision checks. The first survey took 14.405s and logged no refusals. Native terrain and Pack 2 save state remained byte-equivalent.

The [independent replay](route-replay.json) used the recorded route, recomputed current scenery residency from each stance, and confirmed all 517 points in both directions. It then walked from the last cell center toward the fractional lift, jumped through the actual wind owner to Y144.12, and walked to the grounded original Lattice Entrance. It took 11.455s in a separate native process while independent development ran. Neither duration measures installed performance or a development speedup.

The route SHA-256 is `2330d9262bb5ad48a60382a9111cb445c9afc63bb73ce3e2060db663b1bdb2825`. The [full native stock fixture](stock-spawn.json.gz) decompresses to SHA-256 `a471a68d96fbbf98b0e2ced4d489cf6e5d555f83e60a3d478de7f31a84d7b3c0`. The prior v896 bridge, upper crest and fluid evidence keeps its existing scope. [v896 proof](../../2026-12-12/v896-breakwater-wash.json)

## Bounded lower-fall refusal

From the previous grounded upper-crest viewpoint `[621.5,147,516.5]`, the screen considered 1,899 foot positions and found 450 supported, dry positions connected on its centered grid. The scan used X598 through 640, Y139 through 177 and Z489 through 532. It cast 4,387 original fluid rays using five coordinates per target and a 31m visual limit. No screened position saw the original bottom cell at `[615,155,505]`. The scan took 7.470s. A different original viewpoint can still qualify the lower fall. [Raw lower-fall refusal](lower-fall-bounded-refusal.json)

## Commands from a clean checkout

```powershell
$evidence = 'docs/developer-checkpoints/evidence/2026-12-14/breakwater-v97-stock-approach'
node tools/world-ascension/audit-breakwater-stock-approach.mjs "$evidence/stock-spawn.json.gz"
Get-Content -LiteralPath "$evidence/screen-lower-fall.mjs.txt" -Raw | node --input-type=module - FRESH_LOWER_FALL_REPORT.json
```

The next installed gate uses the exact native ground fixture through the existing spillway runner. Set `VEILREACH_ORIGIN` to the separately verified private immutable preview and use the repository Chromium and Playwright setup. The upper fixture can reuse its precise original saved JSON when the release carries the same course source. The browser runner walks from regular spawn and repeats the stock approach after disconnecting the origin. Lower-fall images require a distinct accepted sightline.

```powershell
node --input-type=module -e "import{readFileSync,writeFileSync}from'node:fs';const r=JSON.parse(readFileSync(process.argv[1]));writeFileSync(process.argv[2],JSON.stringify(r.groundedUpperFall.native),{flag:'wx'})" docs/developer-checkpoints/evidence/2026-12-12/v896-breakwater-wash.json FRESH_UPPER_FIXTURE.json
$env:BREAKWATER_ROUTE = 'FRESH_UPPER_FIXTURE.json'
$env:FRONTIER_SPILLWAY_STOCK_ROUTE = "$evidence/stock-spawn.json.gz"
$env:WINDCUT_REPORT = 'FRESH_INSTALLED_REPORT.json'
$env:BREAKWATER_IMAGE = 'FRESH_UPPER_CREST.png'
node tests/veilreach-expansion-windcut-browser.mjs --breakwater-wash=27206
```
