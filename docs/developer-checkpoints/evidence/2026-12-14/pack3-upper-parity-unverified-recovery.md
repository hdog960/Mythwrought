# Pack 3 upper roof parity recovery

Both shader corrections in this snapshot are **UNVERIFIED** for release. The published base is commit `7347e17d26839334b665162dcc6d259ec0709cfb` at checkpoint 1267, implementation `83762789ea53542ce3c7319ed7abf682e16ba2f7`, and stage `20261214-v1231`. Its shell manifest SHA-256 is `ecaad70a7b14ac1b13d22b9ac147e29b67adf8ccb464712af96daea79831775b`.

The first private stage applied the runtime diff from `fd8688a0a0e267dbabcf4493631ed40c1309a53e` to that exact base. Its release was `20261214-roofuv-unverified-rc1` and its 1,475 verified shell assets used manifest `20261214-v123101`, SHA-256 `a770f4c0ae2ea44a2178ac86dcaec88f61bf50c02e3588f4a212cafb2f8cea89`. The first report preserves all four above-detail RGB failures, with maximum delta 13 and zero silhouette differences. Beneath passed the optical view limits. The comparable v1230 above-detail image had 31 RGB failures with maximum delta 19, the same reference image, and the same 190,337 art-active pixels.

The fixture is the authenticated 84-cell overlay for source `14a3ebea74e6b547f83734000a1bc113b29dcd366aaedf658bc020f4c9ea555f`, raised 32 cells within one upper owner for the shader replay. Its 7,684 visible triangles use 5,880 packed vertices, 257,784 bytes and 23,052 indices. Source, overlay, shaders, renderer, zero WebGL errors, per-view tolerances and first failures are pinned in the raw report.

## Next private stage

Materialize the published base in an isolated directory. Use the prior candidate's runtime diff followed by the edge change in this snapshot. The edge change lets the compact pigment shader use the same interpolated UV as the source and existing detail filter. Native projection of failure pixel `[190,21]` reconstructed source U as approximately -0.00011288 and compact U as -0.00011301. The existing clamp switches all three pigment hash cells from -1 to 0. A second residual sample lies at a rasterized boundary. The other two pixels did not cross a hash boundary in the CPU model. GPU output remains the acceptance authority for all four.

The edge candidate passed 33 native checks in the four focused suites.

```powershell
node --test tests/pack3-runtime-stage.test.mjs tests/pack3-dense-builder-budget.test.mjs tests/pack3-live.test.mjs tests/civ-pack3-placement-owner.test.mjs
```

Pin a fresh private stage version and release in `sw-nonblock-stage.js` and `sw-m5.js`. Build and independently verify the manifest from the stage root. Use the clean renderer checkout's script if the stage contains only shell files.

```powershell
node scripts/ci/build-stage-cache-manifest.mjs
node scripts/ci/build-stage-cache-manifest.mjs --check
Get-FileHash -Algorithm SHA256 -LiteralPath nonblock-stage-assets.json
```

Verify the two changed runtime digests against the Git diff independently of the manifest. Use a unique loopback port and fresh Chrome profile. Allow one browser lane for this run. The first run used Chrome 159.0.8154.58 with Playwright 1.58.2 and SwiftShader. From the renderer checkout, run the same command with the private preview root, browser path, approved Playwright module location and fresh output path.

```powershell
$env:VEILREACH_ORIGIN = 'http://127.0.0.1:49192/'
$env:CIV_INDEXED_ROOF_CANDIDATE = 'desert-contact-upper'
$env:CIV_INDEXED_ROOF_RELEASE = $candidateRelease
$env:CIV_INDEXED_ROOF_ART_PARITY_SHA256 = $candidateManifestSha256
$env:CIV_INDEXED_ROOF_REPORT = $newReportPath
node tests/civ-indexed-snow-roof-browser.mjs
```

Compare the reference, geometry, overlay, shader and manifest digests with the recorded inputs. Require both views to meet the original coverage, zero silhouette difference and maximum RGB delta of 1. Preserve another refusal as its own report. If residual pixels remain, use a separate diagnostic pass to capture the source and reconstructed UV, floor hash cells and art footprint at those framebuffer coordinates. Keep the original first report and strict gate independent of that diagnostic.

Discard the partial shader changes by starting again from the published base. Keep the two original refusals attached to the releases that produced them.

## Edge candidate and next diagnostic

The edge candidate's first installed run used `20261214-roofuv-unverified-rc2` and verified manifest `20261214-v123102`, SHA-256 `83402f3bad2abf4cc234e29d0f24ba220f37ad8e7f700296e469cbed5f7041d2`. It preserved both reference image digests and the beneath output. Above detail retained zero silhouette difference and 190,337 art-active pixels. Two exact pixels, `[394,228]` and `[354,404]`, remain outside the existing RGB tolerance by at most 7 channel values. The preserved first report has SHA-256 `9b9e009c1bf88d614578f32c47b72d1dfc204cbf9656e4999bd1db90392d2739`.

Reuse those exact rc2 bytes in a fresh browser lane. Set `CIV_INDEXED_ROOF_ART_PROBE=detail-residual` in the PowerShell invocation above and give the diagnostic a separate report path. The opt-in trace checks both coordinates against the strict output before collecting interpolated UV, footprint, distance, source color and provoking vertex through the same diagnostic link. A successful trace still carries the unchanged strict result. A diagnostic color control failure remains attached to that run.

## Source-literal interpolation candidate

The rc2 GPU trace reproduced both strict images and confirmed U hash crossings at both remaining pixels. At `[394,228]`, U was approximately 0.99999881 for the expanded original and 1.00000048 for compact. At `[354,404]`, U was 0.74999940 for the expanded original and 0.75000000 for compact. The original and compact samples select the same face, with closely matched footprints. The raw trace SHA-256 is `e39692cc5af6ff4651eb54f689bd24baef55ced4d7473d63ad10496deac4c1d5`.

The new **UNVERIFIED** runtime candidate assigns two-bit codes to each tile axis coordinate. It interpolates each bit and its complement independently as literal endpoints and selects them using the original provoking vertex. Exact source triangle order, UV endpoints, face colors, material and positions matched in 256 roof orientation/contact variants. All nine pinned fixture sections fit the inherited 12,000-vertex, 432,000-byte and 24,000-input bounds. The raised 84-cell fixture uses 9,054 vertices, 372,048 bytes and 23,052 inputs. Lower compact buffers retain the published aggregate SHA-256 `f91c8fe4dd97e4d924dc629fa7c8af01084df76de213ddb8adacf9e248d7737a`. Ordinary noncompact upper roofs retain the original geometry, and a dense mixed section keeps its existing representation when the literal one cannot fit.

```powershell
node --test tests/pack3-literal-roof.test.mjs tests/pack3-runtime-stage.test.mjs tests/pack3-dense-builder-budget.test.mjs tests/pack3-live.test.mjs tests/civ-pack3-placement-owner.test.mjs
```

The native run passed 38 tests. For the next immutable private candidate, use the original strict browser command with `CIV_INDEXED_ROOF_ART_LITERAL=1` and the probe unset. This requires every compared triangle to use the exact ordered literal representation and its UV vertex error to be zero. Record the available varying vectors, shader digests, optical results and offline recovery. Physical iPhone qualification and performance remain open.
