# Balanced exterior drawing on #693

These are renderer timing controls using the existing reviewed Mountain #689 B and Forest #687 A armorer sites. Both ran headless Chromium 156 on ANGLE SwiftShader, Linux, with fresh isolated profiles, the installed offline shell and the same pinned source, placement, paving, camera and initial ledger within each comparison. No job, trade, normal Save, cold restart or catalog credit was taken. The B06 upload is historical context only. The actual controls have different sites.

## Results

| Source | Owners | Baseline frame | Four accepted frames | 25 s draw gate | Headroom | Projected corners | Full visual interval through PNG |
| --- | ---: | ---: | --- | ---: | ---: | ---: | ---: |
| Mountain #689 B | 8 | 212 | 221–224 | 23.608 s | 1.392 s | 20,544 | 65.062 s |
| Enchanted Forest #687 A | 10 | 196 | 205–208 | 22.230 s | 2.770 s | 19,800 | 55.300 s |

Both stock programs hit the original 25 s deadline before a frame could meet freshness. With the same prior prewarm on both sides, the first four full-size observations returned in 18.719 s stock versus 7.926 s patched on Mountain, and 13.278 s versus 8.086 s on Forest. These first four frames are a throughput measurement only. They do not count toward the required fresh streak. The host received four frames within budget in each stock run and twelve in each patched run. The stock completion times are unknown.

| Matched full-size scene | Mountain | Forest |
| --- | ---: | ---: |
| Mesh vertices | 201,634 | 235,728 |
| Upper vertices drawn | 85,036 | 29,314 |
| Upper GPU bytes | 2,333,560 | 1,133,280 |
| Full-size observations in diagnostic log, stock / patched | 8 / 24 | 10 / 23 |
| Unwanted, missing, pending or undrawn source owners | 0 | 0 |
| Restore through layout and post-guard, stock / patched | 11.974 / 8.351 s | 11.072 / 3.820 s |

The diagnostic log spans layout, witnessing and any post-capture or late reads. No layout, late or screenshot frame filled the fresh streak. The raw JSONs contain every received frame and observation, including all source owner keys. The image files test8.png and test10.png are the original patched captures.

The draw timer starts on return from the fresh witness baseline after the full-resolution three-frame layout gate. The timer includes host collection and source checks. Frames through baseline + 8 earn no credit. The PNG, its independent before/after geometry checks and the ledger postcheck follow the draw gate. Both PNGs are 1252 × 595 at Balanced. Both runs used one live actor and one actor draw call per observed frame, 100 HP, an active writer and the actual lease. Source checks included all numeric cells plus the Pack 5 fixture and the complete eight-corner projection for every row. The pinned camera and original verifier govern readiness. No changes were made to thresholds, scene, actors, ownership, game rules, rendering budget or stream caps.

The measured in-window frame cadence over the 12 returned frames was 0.511 FPS on Mountain and 0.570 FPS on Forest. This is a slow software renderer. These are individual draw-gate passes. They do not establish a gameplay FPS pass, platform qualification, a repeatability guarantee, or a seven-minute whole-job result. The public renderer remains unchanged outside loopback Alpha.

## Cause and change

Every full-size sample in both completed captures had all its expected owners drawn. The mesh counter stayed at 50, with 25 spawn meshes and 25 at the seat, and the pending count stayed at zero. The stock compact prewarm already exercised the bounded source queue. There was no evidence of repeated source generation across restoration, so the patch preserves that scheduler. The timing problem remained on frames drawing existing GPU buffers.

The new code scans each ordinary terrain buffer's packed Float32 tags once during upload. It stores a small palette ID in a WeakMap keyed by that exact WebGLBuffer. No mesh or vertex copy survives. Four shared program variants cover the supported supersets of surface, stone, compact roof and Pack 1 tags. An unsupported combination, uncertain fractional tag, missing binding or failed link keeps the full program. A context rebuild creates new maps. The packed opaque path already explicitly sets material zero. The specialized path is confined to Balanced loopback Alpha. Each selected program still gets the stock camera, lighting, fog and quality uniforms on its first use each frame, with the previous program restored in a finally block. The vertex source, selected material formulas, compact sampling where needed, index ranges, winding, draw order, draw count, depth state and transparent pass are unchanged. No image or frame is reused.

## Applying and reproducing

Use a private detached #693 tree at 3cc8806012db03ef830022acf990c5e27b339970. The two source files and one new test are in renderer.patch. The prior prewarm.patch is separate and only needed for the test driver and its prewarm tests. Skip that patch if already integrated. Both patches applied and produced byte-identical files on dcd20355ae03f8788b8acdeb9746cea20028cee4. That newer head has no live result in this packet.

For these commands extract this ZIP into a sibling named Draw693. Commands run at the root of the detached repository. The small private shell delta is for the exact #693 checkout only. A newer tree needs its own regenerated shell hashes. DOT owns integration. No release or queue files are part of renderer.patch.

```sh
git -c core.whitespace=cr-at-eol apply ../Draw693/renderer.patch
git -c core.whitespace=cr-at-eol apply ../Draw693/prewarm.patch
git apply ../Draw693/private-shell-693.patch
node scripts/ci/build-stage-cache-manifest.mjs --check
sh ../Draw693/tests.sh
node ../Draw693/verify.mjs prewarm 689B ../Draw693/test8
node ../Draw693/verify.mjs prewarm 687A ../Draw693/test10
python3 ../Draw693/report.py
```

The focused test run passed 72 of 72, including the intentional link-failure fallback. The two offline verification commands check the actual receipts against the pinned tree and each rejects 16 negative controls. The original evidence remains unchanged. The separately executable parity.mjs uses real WebGL2 with generated test triangles and the actual compact atlas. It checks the exact stock shader hashes before comparing the programs. Across 12 paired draws, 435,456 RGBA pixels had zero differing channels. The synthetic tests are separate from installed results. Full live screenshots vary with sky, motion and lighting.

For an authorized diagnostic rerun only, use the same Linux Chromium and Playwright 1.62.1 environment and choose unused destination names. Run sequentially. No live rerun is needed for offline receipt verification.

```sh
node ../Draw693/parity.mjs
MW_PRESTIGE_QUALIFICATION=1 TRACE_ONLY=1 node ../Draw693/stock.mjs prewarm 689B ../Draw693/new-stock8
MW_PRESTIGE_QUALIFICATION=1 TRACE_ONLY=1 node ../Draw693/stock.mjs prewarm 687A ../Draw693/new-stock10
sh ../Draw693/run.sh 689B new-test8
sh ../Draw693/run.sh 687A new-test10
```

Each profile verifies all 2,154 shell entries and goes offline before the real launch. Both measured sides begin the game at 1032 × 380 Economy during boot and use the same prior prewarm, restore and fresh witness protocol. The shell manifest contains 2,156 assets, including two staged updater files outside the 2,154 cached entries. The only patched shell asset differences from the pinned manifest are main.mjs and gpu-pipeline.mjs. The stock script serves those two files and manifest from the pinned Git blobs. Forest stock ran directly in the unmodified tree via canary.mjs with tracing enabled. The two stock runs also recorded WebGL shader source and upload tag histograms, adding diagnostic overhead at setup. No such WebGL hooks were enabled for either successful capture. The same passive frame observer recorded both sides, including possible late diagnostic samples. Only host-returned frames inside the 25 s deadline may count. No timing extrapolation for censored stock runs is used.

The attempts directory retains the early missing numeric resolver error and two health-read stalls before the compact boot. Those attempts stopped before a drawing measurement. The health gate remained 20 seconds. Actual input sources are the pinned Git artifacts, independent of these diagnostics. Prior-history.json records the separate B06 evidence from the preceding handoff.
