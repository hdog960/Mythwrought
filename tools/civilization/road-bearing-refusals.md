# Road bearing refusals on dev 1448

Set `captureBearingRefusals: true` in the existing road-rank input or in the pose argument to the archived-road preflight. The archive still requires its current site, source, placement and paving pins. The sampler uses the same stock footing invocation and read budget.

Read `bearingRefusals.foundation` on the rank result or `evidence.bearingRefusals.foundation` on the archive result. It preserves up to three measured foundation-depth and surface-rise refusals. The separate `setback` list preserves up to three setup refusals and cannot consume the foundation budget. Setback Y stays unset when the probe stopped before completing the setback reads.

For a later brush review, start from one foundation sample with a measured base and a still-current owner image. Recheck the complete protection and reservation envelope and find an actual walkable outlet before proposing terrain or paving. The sampled heights describe the observed contacts. A projected retained-road endpoint still needs a verified route.

```sh
node --test --test-name-pattern '^indexed bearing refuses impossible rotated Town plots' tests/civ-settlement-composition.test.mjs
```

The focused fixture records three distinct setback refusals before the first depth refusal, verifies depth and rise are still captured, and compares the serialized stock result and memo calls with capture off. No world is opened.
