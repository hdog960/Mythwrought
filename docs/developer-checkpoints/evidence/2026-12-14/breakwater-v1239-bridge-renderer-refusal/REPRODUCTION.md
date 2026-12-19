# Breakwater v1239 stock approach and renderer refusal

The first fresh installed run used implementation `df063fa3feef5f6faa20186701865ef58c7cf4da`, release `20261214-upper-composition-trail-ration-rc1`, and immutable manifest `fe3d4990dd8b3d5aaf3689aa8769f84680388d9b6f93e6124551da9aa06eb957`. Chrome 159.0.8154.58 and Playwright 1.58.2 ran in a separate 640×300 mobile-layout profile. The process exited 1 after 559.050s and its profile root was empty. [Run provenance](run-provenance.json)

The original seed 27206 v97 world completed all 499 ground stops from ordinary spawn at the existing horizontal and vertical tolerances. Willowfield reopened at the exact original grounded pose and its active owner safely allowed the runner to re-press held stock input. Play reached the fractional original updraft, ascended, and walked to Lattice Entrance and Pillars. The run stopped at `[548.8166935656385,152.0006452986526,516.5735202919082]` while heading east to the original Breakwater island. The page recorded exactly one error, `Invalid fluid selection ray`. The upper-crest capture and online spillway evaluation, the cold stock replay, and the lower-fall visual gate remain open. [Raw report](report.json.gz) · [Raw runner log](runner.log.gz)

The native viewport sampler reproduces the error at the same pose with the stock 374×245 canvas after the regular grip and bezel layout. A single native cobble in isolated scratch storage activates the same nonempty Pack 2 sidecar condition. It exercises the original fall and terrain and leaves the scratch state intact. An unpaved control evaluates all 459 view samples. The otherwise unchanged run detects three errors from the 80m renderer view passing its whole reach into the 64m Pack 2 fluid selector. The actual renderer survey stack throws, and the third offending sample contains the original feed at `[614,170,505]` with an absolute hit distance of 68.139235m. The first two sample rays have nearer solid hits. A prereplay using the full handheld aspect instead of the actual canvas returned zero errors. A subsequent diagnostic expected a falling cell and found the original feed instead. [Native reproduction](native-renderer-reproduction.json.gz)

Raw report SHA-256 `a6940248b7efd5a221068699f82ce1c5d87f5287d9309f3e468bac6936674eeb`. Raw runner log SHA-256 `b7dcfe11ad36bac98380ae93c04045b30187149110f3c9aa84b4488bfe32ffb5`. Native reproduction SHA-256 `fb3b5c046aaf5b4fc58cb1dcc89d7bed0920325ee8ed83734ed7476872ed0d7f`.

From the verified v1239 source checkout, decompress the first installed report with Node and supply its absolute path. The native probe needs neither Chromium nor a live save.

```powershell
Get-Content -LiteralPath ABSOLUTE_REPLAY_MJS_TXT -Raw | node --input-type=module - ABSOLUTE_ORIGINAL_REPORT.json FRESH_NATIVE_REPORT.json
```

## Candidate native correction

Commit `306e06200bef8677b98d70323c28db395aeaca66` keeps the stock 80m viewport survey and the existing 64m cell-local water selector. The terrain ray places its long fluid probe just before the candidate cell, invokes the original physical selector within its limit, then compares the resulting absolute distance against the original solid hit. The exact failure pose now completes 459 viewport samples and 120 nearby terrain sampler steps. The two closer solid hits retain their exact results. The 80m query returns the original feed at 68.13923512644854m and the 64m query does not reach it. The original native terrain and scratch sidecar remain exact. [Native comparison](native-long-view-candidate.json.gz)

The regression for the original generated Breakwater case failed before the change. The original spillway and player movement suites passed 15/15 with the change, and direct water and water-index suites passed 23/23. The corrected installed continuation remains open. [Before](native-long-view-before.log.gz) · [Spillway and movement](native-long-view-after.log.gz) · [Water and index](native-water-owner-regressions.log.gz)

```powershell
node --test tests/veilreach-expansion-cloudwell-spillway.test.mjs tests/movement12-p2-water-world.test.mjs tests/movement12-p2-transitions.test.mjs
node --test tests/block-packs/pack-2/water.test.mjs tests/pack2-water-index.test.mjs
Get-Content -LiteralPath ABSOLUTE_CANDIDATE_REPLAY_MJS_TXT -Raw | node --input-type=module - ABSOLUTE_ORIGINAL_REPORT.json FRESH_NATIVE_CANDIDATE.json
```

The raw native candidate report SHA-256 is `23d5cf0abfa5c080d08fa803f38347e6cc5768ce9a2bec95ac5bb66275a619aa`. The native corroboration does not measure GPU performance.

The follow-up starts from the exact stopped Pillars pose and holds the original forward input through stock physics while stepping the native viewport sampler. It reaches the dry original Breakwater island in 731 physics frames at `[600.3812768990384,146.99999049230365,516.5735202919082]`. The sampler reports zero failures and the original native terrain and scratch sidecar remain exact. The installed replay can retain the original upper bridge controls. [Native remaining bridge](native-remaining-bridge.json)

```powershell
Get-Content -LiteralPath ABSOLUTE_BRIDGE_REPLAY_MJS_TXT -Raw | node --input-type=module - ABSOLUTE_ORIGINAL_REPORT.json FRESH_NATIVE_BRIDGE_REPORT.json
```
