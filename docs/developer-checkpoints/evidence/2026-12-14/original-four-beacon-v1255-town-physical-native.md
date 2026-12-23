# Four-Beacon on ordinary Mountain Town terrain

Four-Beacon Cliff Sanctuary is the original Mountain temple `r2:temple:mountain:medium:02`, source `766d57c3e4a83dc51b758b8cc597120d8000c795331461af118f866c748a2349`. Its frozen placement contract specifies north-facing turn 0. Its 1,900 exact Manual 1/4 shapes remain within the whole-seed count. The prior native fixture opened all four upper sections and 671 route edges at base Y13. [Exact fixture and cold evidence](original-r2-trade-upper-receiving-native.md)

Stock City discovery found no Mountain site in the tested primary and alternate regions. Seed 180 returned no site in regions `[-1,2]` and `[2,0]`. Seed `-1763390187` selected Snow and Temperate instead in `[1,2]` and `[-1,2]`. The three farther Mountain metadata candidates `[-4,6]`, `[6,7]` and `[-6,-8]` on seed `1518278573` returned no site. The terrain comparison then used the existing ordinary Mountain Town in region `[0,-4]` of seed `1518278573`, generator `mythwrought-world-ascension-v120`, as a separate optional trade placement scope.

Both Town probes used the exact archived Cragpost placement's source save for this seed and generator. They read its `before` image and reopened the existing primary through the native owner. The Town site retained its natural center `[264,9,-2808]`. The bounded terrain index covered 48 blocks in both directions from `[192,-2838]`, using a natural parcel identified in the archived independent Mountain market survey. An earlier fresh-world admission attempt was stopped after about 95 seconds, before it opened the original geometry. It produced no terrain result. [Archived source stage](original-cragpost-v1208-natural-stage-pair.json.gz) [Earlier natural parcel](original-mountain-markets-v1176-independent-terrain-before-replay.json)

| Native control | Exact result |
| --- | --- |
| Bases up to Y13 in the natural window | 11 ranked centers and 78 distinct poses reached four north-facing mounts at Y11. All four failed the existing Manual 1/4 section budget at `11,-178,0`. |
| Frozen geometry alone at Y11 | The existing Manual 1/4 section validator refused all 256 horizontal phases. |
| Frozen geometry alone at Y12 | The validator refused all 16 sampled phases. |
| Frozen geometry alone at Y13 | All 16 sampled phases passed. The largest section for each passing phase ranged from 10,248 to 11,556 vertices. |
| Exact Y13 in the same natural window | 11 centers and 2,107 distinct poses yielded zero mounts. The survey recorded 1,168 plot-surface, 494 foundation-depth, 69 surface-rise, 172 reservation and 204 outside-band refusals. |

The initial terrain probe took 147.837 seconds and opened one original geometry payload. The elevation comparison processed 288 exact phases in 4.840 seconds and reused the transferred payload. The exact Y13 terrain probe reused that same transfer and took 153.100 seconds. The latter visited more candidate poses and the elapsed times do not establish an end-to-end speedup. Both Town probes preserved the original base and owner bytes.

The bounded runner now screens Manual 1/4 geometry for the same raw R2 trade owner that would materialize it. It uses authored orientation, variant, the authoritative native material overrides and the inherited owner limits. Four-Beacon still needs natural ground that can support a passing phase in its lawful height band. No placement or paving stage was created on this Town ground. Player access to the original ceremonial stance, a staffed temple contract, an installed pass and catalog admission remain open.

Reproduce from a clean checkout with the exact frozen Builder checkout and a fresh output path.

~~~powershell
node tools/civilization/audit-original-trade-section-phases.mjs $builderCheckout $phaseReport r2:temple:mountain:medium:02 $geometryDirectory 11:all 12:sample 13:sample
node tools/civilization/audit-original-city-service-terrain.mjs $builderCheckout $terrainReport 1518278573 mythwrought-world-ascension-v120 0,-4 r2:temple:mountain:medium:02 --turn=0 --town-trade-probe --terrain-reach=48 --terrain-center=192,-2838 --min-base-y=13 --max-base-y=13 "--geometry-directory=$geometryDirectory" --source-stage=docs/developer-checkpoints/evidence/2026-12-14/original-cragpost-v1208-natural-stage-pair.json.gz
~~~

All 22 native plot and settlement composition boundary tests passed. Machine record gzip SHA-256 `6af0561aa8522218712e42bd16d4ae600c5a74d381549b488634b2f0eedc838d`. [Exact discovery, terrain and phase results](original-four-beacon-v1255-town-physical-native.json.gz)
