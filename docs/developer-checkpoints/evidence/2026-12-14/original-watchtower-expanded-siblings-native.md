# Original Watchtower siblings after expanded construction

The preserved 3,030-source census and affected queue classify 40 original Watchtowers above the legacy 2,048 Manual 1/4 cells per world. Twenty-nine fit the 6,144 expanded count on their own, including the already qualified exact large Temperate Watchtower. Eleven exceed that newer count. The report keeps separate Pack 3 and Pack 5 count results for every source. The qualified large original was not re-executed. [Frozen queue](manual14-affected-frozen-queue.json.gz) · [Native results](original-watchtower-expanded-siblings-native.json)

Six of the closest originals were authenticated against Builder `adcdef7351e4c18a0129c50624cad4f7889e828b`. Each was measured at 96 north phases across six base heights using the current individual section owners. Shared natural terrain and combined section composition were outside this diagnostic.

| Original | Manual 1/4 cells | Pack 3 cells | Manual 1/4 section fits | Pack 3 section fits | Both fit |
| --- | ---: | ---: | ---: | ---: | ---: |
| Temperate small 3 | 2,373 | 668 | 52 | 0 | 0 |
| Temperate medium 2 | 3,316 | 698 | 72 | 0 | 0 |
| Temperate small 5 | 3,409 | 599 | 54 | 2 | 0 |
| Temperate small 4 | 3,726 | 585 | 27 | 0 | 0 |
| Temperate large 2 | 5,890 | 2,017 | 81 | 0 | 0 |
| Mountain small 2 | 2,472 | 488 | 0 | 6 | 0 |

The current R3 source receiver refuses the Temperate plaster and Mountain fired brick cells. The exact cross-pack material bridge also requires an authored Pack 5 variant. These sources omit that variant and identify per-cell variants and orientation as unresolved. The initial diagnostic stopped at this strict material error. The corrected batch retains it per cell and uses the catalog default only for independent physical attachment diagnosis. The Temperate plaster cells fail the existing wall-support check because the authored default orientation has no backing in the original local negative-Z cell. The three Mountain fired-brick cells pass the diagnostic attachment owner. Their missing authored variant and sampled Manual 1/4 section failures remain.

The corrected batch took 27.152 seconds at receiver source `454885b6`. No terrain writes, saves, runtime placement, installed work or production admission occurred. These measured phases do not resolve unsampled alignments. The closest unaffected source contract for a separate exact fixture is legacy Temperate medium Watchtower 1, which has 1,842 Manual 1/4, 55 Pack 3, and 28 Pack 2 original cells, with no Pack 5 cells.

~~~powershell
node tools/civilization/audit-original-watchtower-expanded-siblings.mjs PINNED_BUILDER FRESH_REPORT.json
~~~
