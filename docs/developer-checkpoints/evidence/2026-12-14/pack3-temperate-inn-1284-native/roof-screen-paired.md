# Bounded roof screening reuse

The stock placement screen now shares its exact decision when all of an original roof's cells remain in the same physical vertical section. Horizontal alignment, turns, source profile, section identity and the existing 1,024-decision limit still key the result. A roof crossing any physical section boundary keeps its exact elevation in the key. The validated renderer, placement and save paths continue to enforce their own existing budgets.

The benchmark screened all 4,864 linked height and horizontal combinations for the [exact frozen Temperate inn](README.md), once per sample with a fresh production `createHearthRoofScreen` profile. It authenticated one shared fixture transfer, used no Builder archive reads, discarded one warm-up pair and alternated old and new code through three comparable pairs on the Windows Node v26.15.0 host. All six measured executions returned the same ordered result SHA-256 `a560f537ac2f9ecf20e29770da7c06626e1aa32cbaef42d79360549131e638a3`, with 52 passes and 4,812 section refusals.

| Median per exact workload | Prior screen | Bounded reuse |
| --- | ---: | ---: |
| Elapsed placement-screen time | 30.367 s | 6.169 s |
| Process CPU time | 30.672 s | 6.140 s |
| Initial profile setup | 3.15 ms | 2.57 ms |

The three paired measurements total about 105 seconds, before the discarded warm-up and implementation cost. At the observed 24.198 seconds saved per comparable sweep, five comparable executions cover that measured verification time alone. Actual payback also includes the warm-up, implementation and integration. Reuse helps dense same-section height sweeps. A sparse sweep or a source that crosses a section at every surveyed height will save less. Overall settlement placement, runtime frame rate and physical iPhone speed were outside this benchmark.

The [first benchmark record](roof-screen-paired.json) preserves every measured workload and its original acceptance decisions. All 16 focused composition tests passed, including signed depth, surface and upper boundary crossings. The exact source snapshot and standalone evidence are usable from a clean checkout with Node and no personal workspace paths. At the repository root, run:

```powershell
node --max-old-space-size=512 tools/civilization/measure-hearth-roof-screen-sections.mjs FRESH_OUTPUT
node --test tests/civ-settlement-composition.test.mjs
```

No new renderer phase, catalog admission or settlement qualified in this work.
