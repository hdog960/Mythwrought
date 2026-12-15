# Original Sirocco City service and optical scope

The original Sirocco Rift-Court Thermae binds the 71 authored attendant stances and its original north-facing Pack 5 masonry sample through the shared Desert workplace and fixture owners. Both independent signed City controls reopened with their natural terrain, original stone public stations, supported paving and unchanged world saves. The active browser witness is the distinct Ochrekeep v120 seed 1775983142 in turn 0. [Native controls](original-sirocco-city-native-workplace-binding.json)

The exact private v125912 stage retains 197 prior approvals. Its first stock run used the original staffed bathing service at the exact grounded visitor position. A separate disconnected process recovered the original world lease, map point, signed receipts, and worker without repeating the action. [Private stage](original-sirocco-v125912-private-stage.json) ? [Installed service and cold evidence](original-sirocco-v125912-stock-bath-and-independent-cold.json)

The eleven-angle native visual plan mounts all 1,148 original roof, window, and fitting cells. The forward roof includes resident authored clipped surfaces. The rear frame shows the original base and roof mass. One entrance frame sees the entire signed five-cell paving run, the aperture and the true stone sill. A close frame exposes the aperture and sill without relying on the distant approach frame. Seven interior views verify all original timber and masonry features. The initial traditional solid-ray check did not see the Pack 5 masonry sample. The final check uses the stock Pack 5 layer's physical ray and all eight fixture-body rays pass. A separate initial entrance probe inherited the different Qasr sill position. Source inspection resolved the true Sirocco original sill directly under its portal and the final plan preserves all 15 aperture and nine sill checks. [Exact native optical plan](original-sirocco-ochrekeep-native-visual-plan.json.gz)

Rebuild the plan with the pinned Builder checkout. The verified original transfer is optional. The disposable clean archive replay took 8.426 seconds and reproduced all 1,148 source cells and eleven poses. Only the recorded original archive read changed from zero to one. The clean archive plan SHA-256 is `9fbfb02922fcfbf40fac5e229a68da652ad3416d0349cf0b599a21efad563887`. Use the prior exact local profile for visual capture on its original origin serving the verified v125912 stage. This uses the normal stock daylight control and checks the exact prior action ledger and navigation landmark before and after capture.

~~~text
node tools/civilization/audit-desert-workplace-visuals.mjs PINNED_BUILDER NATIVE_PLAN.json.gz --ochrekeep-sirocco [GEOMETRY_TRANSFER]
CIV_CITY_BATH_RELEASE=20261214-sirocco-ochrekeep-private-rc1
CIV_CITY_BATH_STOCK_PROOF=docs/developer-checkpoints/evidence/2026-12-14/original-sirocco-v125912-stock-bath-first-action.json.gz
CIV_CITY_BATH_VISUAL_PLAN=NATIVE_PLAN.json.gz
node tests/civ-original-desert-city-bath-browser.mjs --visual-preflight
VEILREACH_ORIGIN=ORIGINAL_PROFILE_ORIGIN
CIV_CITY_BATH_PROFILE=VERIFIED_SIROCCO_STOCK_PROFILE
CIV_CITY_BATH_REPORT=FRESH_VISUAL_REPORT_JSON
CIV_CITY_BATH_VISUAL_DIR=FRESH_IMAGE_DIRECTORY
node tests/civ-original-desert-city-bath-browser.mjs --visual
~~~

The eleven first images and the two grounded corrections are individually reviewed. The original portal sill and uninterrupted paving are visible in the paving correction. The lower front correction reveals the base in its native grade. The original wide views retain their first lower-front and entrance holds in the review record. [Canonical review](original-sirocco-v125912-canonical-visual-review.json)

## Terminal private catalog verification

The pending City turn-0 catalog uses the exact v1263 commit `0ba300f4ca7d558eb5356af1bec2fdf3da97d377`. It retains all prior 198 approvals, source and geometry rows, geometry pins, and service receiving bytes. The v126301 derivative contains 1,496 source-verified assets and appends one Sirocco payload. The fresh stock run took 24.021 seconds and the separate disconnected readback took 7.796 seconds. The stock v56 catalog shell preserves this additional source's exact original identity and scope. The v125912 v120 service evidence continues to own the witnessed natural bath placement and action. The terminal catalog result is ready for primary integration. [Raw results and packet hashes](original-sirocco-v126301-private-stock-cold-qualification.json)

The shared stage tool reproduced the earlier Sunspire v126101 manifest SHA-256 `a31f04a696f4f100748808029589d83abd394347d8749722b8ce2ca55c3575a9` in a separate static regression. The unchanged v1263 capacity audit returned 198 versions with zero geometry reads.

Use the shared browser setup in [Cross-Codex continuity](../../../CROSS_CODEX_CONTINUITY.md#shared-tool-setup). Prepare a clean checkout of the exact v1263 base, then use the original Sirocco packer and existing terminal stage tool from a checkout that contains this evidence. All output paths must be fresh.

```powershell
$baseCatalog = Join-Path $baseCheckout 'assets/civilization/ordinary-desert-production'
$review = 'docs/developer-checkpoints/evidence/2026-12-14/original-sirocco-v125912-canonical-visual-review.json'
node tools/civilization/pack-original-sirocco-city.mjs $builder $baseCatalog $privatePacket $review
node tools/civilization/stage-sunspire-production-preview.mjs $baseCheckout $privatePacket $preview sirocco-v1263
node tools/civilization/audit-production-catalog-capacity.mjs $capacity $preview
```

From the immutable preview directory, run the checkout's `scripts/ci/build-stage-cache-manifest.mjs --check`, then serve it using the checkout's `tools/devkit/preview.mjs` on a free loopback port. Verify that the manifest's SHA-256 is `c8cd46a93b3a193928844b9596073eb50e4597995bf09845e85b2286fdb5ccce`. Run stock and cold sequentially from the checkout containing the test scripts.

```powershell
$env:VEILREACH_ORIGIN = $origin
$env:CIV_ORDINARY_CHROMIUM_PROFILE = $profile
$env:CIV_ORDINARY_RANDOM_REPORT = $stock
$env:CIV_ORDINARY_REPLAY_RANDOM_DRAW = '1775983142'
$env:CIV_ORDINARY_CATALOG_DECISION = Join-Path $privatePacket 'decision.json'
node tests/civ-ordinary-random-world-browser.mjs
$env:CIV_CATALOG_PROFILE = $profile
$env:CIV_CATALOG_REPORT = $cold
node tests/civ-offline-town-catalog-browser.mjs $stock $env:CIV_ORDINARY_CATALOG_DECISION $capacity
```
