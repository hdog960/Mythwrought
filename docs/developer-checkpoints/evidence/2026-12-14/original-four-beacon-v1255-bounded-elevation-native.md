# Four-Beacon's bounded elevation check on natural Mountain terrain

The frozen north-facing Four-Beacon Cliff Sanctuary has 899 footing contacts and retains the authored four-cell maximum depth, four-cell natural surface rise and 3,000 cumulative foundation cells. On ordinary Mountain Town seed `1518278573`, region `[0,-4]`, the four retained Y11 poses reproduced their original trade entrances and five-step natural approaches. The preceding section check refused all 256 horizontal phases at Y11. A second exhaustive phase check also refused all 256 at Y12. The 16 earlier Y13 phase samples passed the Manual 1/4 section gate. [Previous natural and section records](original-four-beacon-v1255-town-physical-native.md)

Raising an unchanged footprint by two cells adds 1,798 foundation cells across the 899 original contacts. A footprint must therefore use at most 1,202 support cells at Y11 to remain within the existing cumulative budget at Y13. Prepared fills count toward that same total.

| Exact north origin at Y11 | Original Y11 support cells | Support required at Y13 | Y13 contacts beyond depth four |
| --- | ---: | ---: | ---: |
| `[176,11,-2850]` | 1,910 | 3,708 | 293 |
| `[177,11,-2851]` | 1,849 | 3,647 | 263 |
| `[175,11,-2849]` | 1,980 | 3,778 | 323 |
| `[177,11,-2850]` | 1,889 | 3,687 | 281 |

The original Builder planner also returned `foundation-depth` when each of those footprints was passed the raised target with the unmodified terrain, full clearance and stock trade entrance callbacks. The bounded diagnostic checked the union of the four footprints and their immediate one-cell neighbors. All 20 candidate anchors exceed 3,000 total support cells at Y13, with counts from 3,599 to 3,854. Every anchor independently exceeds the existing one-cell fill allowance. At the best anchor `[178,13,-2852]`, 235 contacts need a soil correction to reach the four-cell depth limit. Of those, 48 require two cells, alongside the existing limit of six guarded one-cell fills for the whole settlement.

The native diagnostic observed 1,159 distinct terrain columns through the stock bearing owner on the archived Cragpost v120 `before` image. It used the authenticated transferred original once, preserved the source save and owner bytes, and attempted zero mounts. The archived source opened in 94.622 seconds, and the complete check took 96.026 seconds. The separate exhaustive Y12 phase check took 4.715 seconds. Because the raised plans fail their clear bearing bounds before approaching the entrance, the data give no raised ceremony or road result.

The tested parcel needs a different bearing footprint to accommodate the Y13 pose. A possible foothold needs mean natural bearing of at least 8.663 across the full authored contact set, no contact below Y7 and no more than six contacts at Y7. Any actual parcel still needs protected-source, footprint clearance, native approach and section verification. The evidence is limited to 20 local anchors, the exact original and north turn 0.

~~~powershell
node tools/civilization/bounded-four-beacon-elevation-pilot.mjs $builderCheckout $geometryDirectory $freshNativeReport
node tools/civilization/audit-original-trade-section-phases.mjs $builderCheckout $freshSectionReport r2:temple:mountain:medium:02 $geometryDirectory 12:all
~~~

Machine record gzip SHA-256 `61c2d3d5464e2eed601b7aadce55e6a598dfe2fdb10ebdb6ab635bb23b8fad45`. [Exact native footing and Y12 phase evidence](original-four-beacon-v1255-bounded-elevation-native.json.gz)


## Independent Town discovery

On the same stock Cragpost seed and generator, regions `[-6,5]` and `[0,-6]` both have Town class and primary Mountain metadata. Both sit outside the earlier v1176 Mountain market region search. Stock discovery refused both sites before loading Four-Beacon geometry or probing a plot. The archived source and owner saves stayed byte-identical.

The archived world reopened in 31.062 seconds and the complete two-site check took 40.148 seconds. These two regions provide independent discovery controls on the same seed. They leave a valid natural Mountain Town parcel and full Four-Beacon service qualification open.

~~~powershell
node tools/civilization/audit-four-beacon-independent-town.mjs $freshDiscoveryReport
~~~

Discovery report SHA-256 `cb4efce9ec265f8a233f74baad839e3fc58e3601ce580eceb0ad11fd23c7aaca`. [Exact Town discovery controls](original-four-beacon-v1255-independent-town-native.json)
