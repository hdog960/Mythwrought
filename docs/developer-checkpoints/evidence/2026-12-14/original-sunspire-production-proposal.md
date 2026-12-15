# Sunspire private production proposal

The proposal uses the single original `r4:schoolhouse:desert:large:01` at `7bf9c28bdcab8aeb0696f8afd35dff5380f814b77bc45ea9b86b7ab1d90d7b6d`. It exposes the existing teacher, exact classroom observation and workday in ordinary Desert Cities at the independently witnessed turns 0 and 2. The original school authority supplies those behaviors. The entry has no Adventure Journal lesson or reward.

The native preflight authenticated both frozen placement and road receipts, both actual installed 42-stop courses, both original teacher registrations and the two exact disconnected Chromium restarts. It loaded the original full geometry from the pinned local transfer without reopening the Builder archive. Against the verified 197-entry catalog it retained all eight existing receiving rows with SHA-256 `90fa5e86d13e58b93913accfeda1876fa088b25eb3f8d9d332cf6dd1d19871bf`. Native preflight took 353 ms. An explicit unapproved visual review refused before any candidate output. The canonical reviewer accepted both nine-view sets, including the corrected north rear and south front. [Canonical visual review](original-sunspire-v125601-canonical-visual-review.json).

## Exact visual input

Use schema `mythwrought.sunspire-canonical-visual-review.v1`. Bind `sourceVersion`, release `20261214-sunspire-private-rc1`, `visualApproval: true` and `productionQualified: false`. The two `entries` are Sungate first and Duneward second. Each entry records the exact `identity`, original placement `plot` and nine `views` in optical index order. Each view records its `id`, repository evidence-relative `captureReport`, SHA-256 of that stored compressed report as `reportSha256`, and SHA-256 of its unaltered PNG as `screenshotSha256`. The reviewer must select the independent north rear and south front supplement reports for those two views. The packer binds each approved PNG to its native camera plan, measured framebuffer, stock daylight, grounded position, exact source geometry and prior installed receipt proof.

Run from the checkout containing the Sunspire evidence and existing receiving owner. The first command checks existing inputs and writes nothing. The second requires the approved visual packet and a fresh private output directory.

```powershell
node tools/civilization/pack-original-sunspire-school.mjs $builder $priorProduction --preflight
node tools/civilization/pack-original-sunspire-school.mjs $builder $priorProduction $privatePacket $visualReview
```

The existing service writer assembles one pending candidate after authenticating the full original catalog. It preserves all 197 prior admissions, all prior geometry pins and source rows, and the receiving file byte for byte. The private terminal verification below passed with both exact turns. The packet is pending the canonical intake. The production catalog and runtime files in this checkout retain their existing versions. [Exact prior installed scope](original-sunspire-v125601-scoped-preview.md).

## Terminal private stage against v1261

The product base is `a74f31893a13cfdc9805acfc2a71a8083e41bd75`, v1261 `20261214-sirocco-receiving-rc1`. The immutable derivative v126101 `20261214-sunspire-production-candidate-rc1` has 1,494 cache assets and manifest SHA-256 `a31f04a696f4f100748808029589d83abd394347d8749722b8ce2ca55c3575a9`. The stage program authenticated every v1261 source byte, preserving all 197 prior admissions and all eight service receiving rows. It added one pending geometry payload and its matching three metadata files and recomputed the release shell. The first staging preflight encountered the duplicated root and index alias. The second allowlist check caught the index alias changing with the root. Verified staging preserves both manifest paths and their identical digests. An earlier preflight-only decision omitted the explicit turn field consumed by the cold runner. The terminal build and a second reconstruction produced identical manifests.

The first fresh profile created a normal offline Survival world in 21.033 seconds using one controlled draw for the original Sungate seed 1467945716. It preserved the historical schema-1 slots and checked the catalog through the production runtime. A separate Chromium process reopened that installed profile disconnected in 8.091 seconds. Both lookups returned the exact City-only original at turns 0 and 2, loaded only that original geometry, retained all 3,030 source identities, and observed zero page errors. The cold process recovered the same leased world from a service worker document. Earlier separate private stages established the original placement, paving, teacher, and grounded classroom service in both geographic orientations. The terminal passes establish the production selection and recovery gate for this individual pending original. [Raw reports, timings and pins](original-sunspire-v126101-private-stock-cold-qualification.json).

Use the shared browser tools documented in the [continuity guide](../../../CROSS_CODEX_CONTINUITY.md#shared-tool-setup). Fetch the exact base product object in the project Git checkout. Populate `$priorProduction` with the four files under `assets/civilization/ordinary-desert-production/` from that object. Their exact hashes appear in the base manifest. Prepare the private packet from the pinned Builder source and committed visual review as above. Use the committed capacity report for this exact immutable manifest. To regenerate its standard matrix, run `node tools/civilization/audit-production-catalog-capacity.mjs $capacity` from a checkout materializing the same candidate assets.

```powershell
$checkout = (Get-Location).Path
node tools/civilization/stage-sunspire-production-preview.mjs $checkout $privatePacket $preview
$manifestTool = Join-Path $checkout 'scripts/ci/build-stage-cache-manifest.mjs'
$previewTool = Join-Path $checkout 'tools/devkit/preview.mjs'
# In the immutable preview directory, run:
node $manifestTool --check
node $previewTool 4237
```

Use a fresh profile and unique raw outputs in the browser terminal. These two test processes run sequentially in the same lane.

```powershell
$env:VEILREACH_ORIGIN='http://127.0.0.1:4237/'
$env:CIV_ORDINARY_CHROMIUM_PROFILE=$profile
$env:CIV_ORDINARY_RANDOM_REPORT=$stock
$env:CIV_ORDINARY_REPLAY_RANDOM_DRAW='1467945716'
$env:CIV_ORDINARY_CATALOG_DECISION=Join-Path $privatePacket 'decision.json'
node tests/civ-ordinary-random-world-browser.mjs
$env:CIV_CATALOG_PROFILE=$profile
$env:CIV_CATALOG_REPORT=$cold
node tests/civ-offline-town-catalog-browser.mjs $stock $env:CIV_ORDINARY_CATALOG_DECISION $capacity
```
