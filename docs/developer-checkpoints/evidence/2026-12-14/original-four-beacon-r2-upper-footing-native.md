# Four-Beacon Cliff Sanctuary construction limits by exact pose

The v1251 original-version reconciler records a stale v1032 cross-pack occupancy exception for Four-Beacon Cliff Sanctuary, `r2:temple:mountain:medium:02`, source `766d57c3e4a83dc51b758b8cc597120d8000c795331461af118f866c748a2349`. Its pinned source contains 1,900 unique Manual 1/4 cells and no native overrides. The receiving stack changed at `e8121e14` to mount upper furnishings through the stock terrain owner. The original altar at local `[14,3,28]` still uses the source-declared ceremonial variant. It now mounts successfully at the old Y17 fixture, where its world anchor is at Y20. The following upper terrain check distinguishes the original occupancy exception from the current mesh limit. [Frozen v1032 comparison](original-temple-regional-materials-v1032-native.json)

| Exact north fixture | Result on receiving checkpoint 1285 |
| --- | --- |
| `[0,17,0]` | Original upper mesh staging refused `sky:0,1,0`. |
| `[8,17,8]` | Original upper mesh staging refused `sky:1,2,0`. |
| `[0,16,0]` | Mounted-furnishing check passed. The stock base mesh refused `sky:0,0,0` when explicitly checked. |
| `[0,13,0]` | All 1,900 shapes, the original altar, all four touched upper sections and 671 of 671 authored route edges passed before and after cold restoration. |

At Y13 the original four upper sections used 352,512, 327,888, 274,752 and 257,904 bytes before and after cold restore. The exact native save snapshot SHA-256 is `5b47354c1162e419cbe07f77a2a222dc2a0a9e78091a25fa5d8c5085b41f895f`. This is a bounded original footing fixture with 148 Manual 1/4 cells left under the existing 2,048-cell ceiling. It leaves natural settlement placement, staffed temple service, installed review and production approval open. The original source describes a public nave, two private meditation halls and an altar apse without a separate authored employee station. The existing workday check retained that refusal.

The original Desert large temple `r2:temple:desert:large:02`, source `dfd2cd211cfc6148f87b98d8befb506ee15495b1e585f5cd6357faf1220e3fd2`, still requires 3,213 distinct original Manual 1/4 cells with no native overrides. The original count check refused it before placement, 1,165 over the existing cap. The first Mountain rerun omitted upper validation and reached cold route checks at Y17. That incomplete native result is retained alongside the corrected measurements and does not qualify that pose.

The five controlled native runs processed one exact source each. Their reported work took 6.77 seconds in total. The unrelated original Desert small butcher preserved its archived native snapshot `883f518c30bac71117716263c3394ed7aef4fc7eea7d8563923f01226bced83d` and staffed workday through the default invocation. All 38 Manual 1/4, Pack 5 and upper geometry regression cases passed.

~~~powershell
node tools/civilization/qualify-trade-building-family.mjs PINNED_BUILDER_CHECKOUT FRESH_REPORT.json 0 1 --workday=temple --derived --sources=r2:temple:mountain:medium:02 --fixture-origin=0,13,0
~~~

Reproduce the controls with `--fixture-origin=0,16,0`, `--fixture-origin=0,17,0` or `--fixture-origin=8,17,8`. For Desert large temple :02, supply that original source and the default fixture argument list. Machine record gzip SHA-256 `820b69228342a0abb6a312590bc8faab9b286ca3079113c72d02615e9d157cf4`. [Exact control records](original-four-beacon-r2-upper-footing-native.json.gz)
