# Single verified placement-stage read before settlement paving

Settlement paving preview already opens the detached placement witness to recover the exact before and staged owner bytes. The former plan comparison opened the same immutable record again. A compact witness can recreate the full native primary, journal and historical terrain during that second read. The shared reader now checks ordered source identities and returns that same fully verified stage. The world and construction owners still reopen and validate their own existing bytes. Staged format, write order, recovery, caps and receipt identities retain their existing contracts.

The helper was based on v1252 receiving commit `eaa1f63856f0752a6e21440ea9b14a4ebf35b269`. The Node 26.15.0 measurement compared the prior two reads with one verified read over three frozen original placement archives. Each archive supplied its real ordered plans. Both paths returned the same complete decoded result, including before and staged save bytes. The runner warmed both paths, alternated execution order and used five rounds of ten checks per path and case. Archive read and setup were outside each timing. No check failed.

| Original archived placement | Format | Record bytes | Expanded owner code units | Two reads median per check | Single read median per check |
| --- | ---: | ---: | ---: | ---: | ---: |
| Second ordinary Desert Town v1108, 14 plots | 6 | 2,089,060 | 3,567,755 | 43.329 ms | 21.267 ms |
| Ordinary Temperate v1226, seven plots with Pack 3 | 8 | 711,883 | 1,296,005 | 14.820 ms | 8.624 ms |
| Duneclasp wall v494 | 9 | 640,620 | 8,098,668 | 137.601 ms | 67.968 ms |

Each saving comes from avoiding one complete decode and reconstruction on the preview path. The test did not measure peak heap, host throughput across complete settlements, renderer performance, or a physical iPhone. Historical v11 Duneclasp is an extension witness, so its safety tests still open and recover it byte-for-byte. An extension cannot pass initial placement identity matching and was excluded from the timing sample.

Run from the repository root using Node 26.15.0.

~~~powershell
node --expose-gc tools/civilization/measure-stage-plan-recheck.mjs
~~~

The native verification suite passed all 42 cases in 142.24 seconds. The unchanged historical v11 witness and controlled AIR extension kept their SHA-256 values through normal, previous-good interruption and journal interruption paths. Native Yarrowbrook Pack 2 paving and Pack 5 furnishing recovery, the mounted Pack 3 generation and stock placement composition boundaries also passed.

~~~powershell
node --test --test-concurrency=1 tests/civ-pack3-placement-owner.test.mjs tests/civilization-settlement-entrance-cuts.test.mjs tests/civ-plot-surface-kind.test.mjs tests/civ-settlement-composition.test.mjs
~~~

Frozen inputs [ordinary Desert Town](ordinary-second-desert-town-v1108-native-stages.json.gz), [ordinary Temperate](ordinary-temperate-neg1777979795-v1226-production-stage.json.gz), [Duneclasp wall](../2026-12-11/v494-duneclasp-wall.stage.json.gz).
