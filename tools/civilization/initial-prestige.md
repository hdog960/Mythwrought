# First road for one original

Use this developer workflow for a **new, pristine v120 Village**. It produces a detached building and paving pair for review. A single building earns no settlement credit. Neither a historical source pack nor an isolated browser gives a site permission, a worker, or a production admission.

## Prepare a first road

From the repository root, run this example with an unused output directory.

```powershell
node tools/civilization/prepare-initial-prestige.mjs tests/helpers/pearfield-initial-prestige.json 3614332607003c9738f154ee2af6c2e4a02fcd8795228c896b918dfb9083f2e9 D:/scratch/pearfield-new
```

The example includes the original six empty owner banks and the authentic Pearfield descriptor. For another case, obtain `before` from `readVillagePlacementSave(storage, seed, {includePack3:true})` on a newly created primary game world. Obtain `site` through `discoverProceduralSettlementSite` before construction. Hash the exact JSON serialization of each, then hash the entire request file. Use the exact source and contract from the repository's bounded Builder pack. Keep the hashes coupled to the actual source and site. An input digest detects drift and carries no authority.

The command reopens the original primary banks in memory, checks ordinary production biome and class support, exact Alpha identity, and rederives the site and source. It refuses occupied saves. It checks flat or stepped approaches for a single turn-zero north entrance and a straight outlet. Radius, distinct column and full check limits are explicit. The score target permits early termination once an unraised entry has been seen. A refusal within those limits does not prove an entire region unusable.

The ranking cache is local to one unchanged world and source epoch. It retains only bearing observations. The current road planner derives new cobbles on real ground. The hillside receiver independently checks the shortlisted plot and entrance. The final stock `preparePrestigeSettlement` repeats the exact checks, including the construction owners, reserved features, water buffer, and stage chain. Only that result can produce `pair.json`. A successful run also emits `summary.json` with actual hashes, refusal counts and separate timings. The selector never writes to the world.

For an empty recess one tile behind the north edge, the selector samples real foundation contacts within the same search budget. It checks the landing separately from the first exterior step. A verified existing porch stays on the original path. A missing porch may use a natural landing or one protected support cell. An adjoining one-block tread still needs independent natural bearing, water clearance and successful stock traversal. The landing and tread share the existing earthwork budget.

### Discover and plan in one process

For an already authenticated, pristine primary, replace the site's two fields `site` and `siteSha256` in the input with `region` (two integers) and `biome`. Retain the original seed, exact six banks and digest, original source, producer and bounds. Pin the resulting file and run the following command. The same pending-intrinsic arguments are supported.

```powershell
node tools/civilization/prepare-initial-prestige.mjs --discover $regionRequest $requestSha $newTrialDirectory
```

The tool opens one primary, discovers one ordinary Village, records the bound request and acquisition, and runs the existing native selector in `plan/`. It revalidates discovery after mounting the owners. The summary's time includes acquisition. Every other site and browser profile remains independent.

### Automatic hill preview

The same command keeps shallow placement first. On a height or support refusal it can use the remaining check budget for up to three full stock biome brush plans. This covers turn-zero originals with a one-cell setback, a footprint up to 96 by 96 and a height up to 64. It stays within the input radius and bearing cache budget. It checks up to twelve extra incomplete masks, allows at most three blocks of lift over the front approach and retains the brush limits of ten blocks of support and 4,096 edits.

A Snow obstruction can trigger a read-only cover proposal. Loose powder needs exact emitter provenance, air behind it and an intact winter floor. An overhanging crown needs a verified whole native Snow tree. A protected branch disqualifies the entire tree. Any proposed removals are recorded separately from the additive brush, even on a later terrain refusal. The maximum combined edit count remains 4,096.

Inspect `metrics.brush` in `summary.json` for protected parcels, attempts and elapsed milliseconds. An unsigned `hillPreview` requires dry contacts, additive terrain, clearance, a stock preflight on the projected grade, new paving on original ground, and two-way travel along the projected doorway and road. The original construction image and the natural outlet stay intact. The planner preserves water and its one-block buffer. It refuses secondary cuts and extra treads. The physical check projects the entry floors only. A mounted doorway and installed gameplay still require a separate proof.

`hill-proposal-needs-independent-review` keeps `ok: false`, exits with code 1 and emits no `pair.json`. The hash in the successful brush attempt binds the compact JSON serialization of `hillPreview`. Keep the request and summary together for independent review. A proposal carries no installation rights.

## Derive a pending Village contract from the frozen original

A reviewed City archive can supply exact source bytes while carrying no Village grant. For a pending turn-zero R1 greenhouse whose frozen source, unmodified placement contract and current selected-service intrinsic report all agree, use the opt-in path below. The ordinary production reader must support the biome and class, the size must have positive Village weight and the exact Alpha source must still be pending.

```powershell
node tools/civilization/prepare-initial-prestige.mjs $request $requestSha $newDirectory --pending-intrinsic $builder $report $reportSha
```

Use a clean pinned Builder checkout and a current report from `qualify-original-building-families.mjs` with `--selected-hearth-services --pending`. The tool rederives the placement from the original foundations and validates the intrinsic dependency closure. It gives only the detached planner a single candidate. The historical settlement, stage, staff, and permissions are excluded. Omitting this option leaves the existing bounded-catalog path in place.

## Verify installed access

Use Playwright and Chromium in a disposable local environment. Supply the current generated cache manifest SHA-256. The UI test serves only verified assets on ephemeral loopback, opens the exact pair via the isolated placement journal, and uses an initial test camera at the road. All measured travel uses stock player input. A worker or sale needs its own corresponding gameplay proof. This passive test cannot establish those functions.

```powershell
node scripts/ci/build-stage-cache-manifest.mjs --check
$seal = (Get-FileHash nonblock-stage-assets.json -Algorithm SHA256).Hash.ToLower()
node tests/civ-prestige-initial-road-browser.mjs D:/scratch/pearfield-new/pair.json ac5f401774d4576e3db4077d01290510f0c834583229ef3b733a6efd87d907b6 assets/civilization/negative743-woodland/5980f67bd4a3facc6bf7df89261785bdef0e27c201bb6ef033411fa92a2a1d91.json.gz $seal D:/scratch/pearfield-browser '[[7.5,1,6.5],[7.5,1,11.5],[7.5,1,14.5],[7.5,1,15.5]]'
node tests/helpers/civ-prestige-session-evidence.mjs D:/scratch/pearfield-browser > D:/scratch/pearfield-browser/launch.json
```

Use a new output and profile per site. The same site's fresh Chromium process reopens its own profile with the origin stopped. The optional post-run inspection reads only those two disposable Chromium session records. Keep the profiles private. The launcher is part of the evidence and changing it invalidates comparison with previously recorded launcher hashes.

## Review the two-site passive case

```powershell
node tools/civilization/prepare-passive-prestige-review.mjs D:/scratch/paired $independentlyCheckedIndexSha D:/scratch/review-new
```

Use the independently checked digest of `inputs.json`. The directory contains the current seven-check prefab manifest, its content-addressed Builder evidence under `artifacts`, and two folders `site-1` and `site-2`. Each folder includes `request.json`, the native summary as `native.json`, `pair.json`, `report.json`, `launch.json`, and the front, inside and returned PNGs. The index binds the producer, Builder tree, current approval baseline, manifest hash and both sets of JSON file hashes. The screenshots are pinned by each report.

The reviewer handles the decorative potting greenhouse, Snowbud and Thimbleglass. For Thimbleglass add `"--builder=$builder"` to recheck the shared intrinsic report against the current frozen checkout, runtime and test dependencies. Both sites must cite that exact report. The reviewer checks every recorded approach and road point, original features, actual grounded travel through each passage, normal Save, disconnected readback, distinct seeds and fresh sessions. For the two recessed displays, the walk must pass beside all four inactive furnishings and reach the rear nave or west wing. Each derived support cell must match the walked level and survive placement and paving. The owner must review the role and images independently. A staged output under `pending-only` exists solely for stock catalog readback. **Never copy it to production.**

To preserve work after a first successful site, include the same manifest and just `site-1` in the index. Pass `--witness-only` as the final argument. The output contains unsigned receipts and `needs-independent-site`. This path never calls a catalog writer. Keep the original launcher, shell and input evidence pinned. Recheck all dependencies when pairing a second site. A changed launcher or cache requires separate review of earlier evidence.

For owner intake, resolve each artifact digest to the matching bytes in the package. Open the prefab and both sites independently with `openProductionQualificationReceipt`, the owner's exact pins and scoped assertion checks. Use the unmodified `entry.unsigned.json`, independently verified expected scopes and the opened receipts with `writeQualifiedOriginalServiceProduction`. Start from the unchanged production packet. Append only the matching producer source and geometry record as shown in the draft assembler. No one-site exception is needed. Recheck dependencies and the staged cache before any publisher decision.

## Paired original theater, detached ordinary Village draft

For a fresh v120 request with the original six banks, use `producer: "frozen-builder"` and the exact original's
`source.canonicalId`, `source.sourceVersion` and `source.placementContractSha256`. Preserve the site, seed, owner
and search bounds. Pin the exact resulting request bytes independently. The source must already be in the
Alpha roster with no production offer. This command checks the frozen trade fixture before world setup.

```powershell
node tools/civilization/prepare-initial-prestige.mjs $request $requestSha $freshDirectory --pending-theater $env:BUILDER
node --test tests/civ-paired-theater-frontage.test.mjs
```

Use the clean pinned Builder checkout. The test uses a controlled stone bench and skips without BUILDER.
The ordinary stock plot planner rotates the entire footprint and both height-two trade openings. It keeps
both five-cell approaches separate, validates their adjacent tips, and joins the first to one short road.
A successful detached run records `ordinary-theater.json` and the matching digest in `summary.json` after
paired stage readback, full footing, door, navigation and two-way walks. There is no hill or terrain-cut
fallback, Prestige installation proposal, grant, NPC, ticket sale or catalog credit.

For an independently authenticated retained predecessor, only the trade fixture and lane checks are shared.
Use `pairedTheaterLinks(input,candidate,road)` with a verified feet-level course from the retained cobble
through the first lane tip, inclusive. Verify both on the reopened draft with `verifyMountedTheater`.
Do not feed an occupied save to the fresh command. Retained plot ownership, old approaches, paving and
reviewed-extension eligibility remain the retained receiver's responsibility.
