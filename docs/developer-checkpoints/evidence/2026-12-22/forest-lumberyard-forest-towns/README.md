# Two Forest Town sites for the original lumberyard

Detached v120 placements of `r3:lumberyard:enchanted-forest:small:1`, version `0a329532fb4cb5a6b20934e7b9d390074a5a8cfbd2aa1a0374a7dda6bed95633`. Neither is signed, admitted or an installed job proof. The stock Town planner found both on untouched ground and paved a real road to each. `receiveForestLumberyardTown` checks each pair again from its bytes.

| Town | Site | Origin, turn 0 | Pair SHA-256 (uncompressed) |
|---|---|---|---|
| Moonroot | seed `167826651`, region `[-3,-4]` | `[-1815,12,-2835]` | `96436e6497a4f59ec6fbad41bfc5489343f1c94f32fb1863fc824b1ba0c5d1bd` |
| Elderreach | seed `27051`, region `[-4,-2]` | `[-2705,13,-1079]` | `fcc182b1612abda7f588227e63e0629d6f8e1250d0555266a8a9dc436bca3d38` |

Moonroot also holds Briarhall's admitted lot. Its lot, setback and road are listed in `moonroot-held-lots.json`, and the planner and receiver both keep clear of them.

To rebuild a pair, run the planner below from the repository root with the pinned Builder `adcdef73`. Moonroot also takes `--source-stage=` with Briarhall's `moonroot-native-pair.json` and `--reserved-village-lots=` with the held lots.

```
node tools/civilization/audit-original-city-service-terrain.mjs BUILDER NEW_REPORT 27051 mythwrought-world-ascension-v120 -4,-2 r3:lumberyard:enchanted-forest:small:1 --town-module-probe --terrain-reach=192
```
