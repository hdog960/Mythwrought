# Civilization integration requests for UNI

Branch `dev/personal/alpha-civilization`. Canonical starting checkpoint `d3b1a7d32885e4b9a9f0ddc2cfaf049ec815cd12`. Reviewed implementation range `d3b1a7d32885e4b9a9f0ddc2cfaf049ec815cd12..0d0e07c4f1e615fbb810412ce03074e4735f80d0`.

## CIV-UNI-1 Ordinary procedural regions

UNI owns the active world lease and normal creation and exploration entry points in `src/main.mjs`. The current settlement path binds reviewed regions to fixed reservation scopes and exact generations in `src/civilization/reviewed-settlement-startup.mjs`. A Civilization adapter now exposes `prepareProceduralSettlementRegion(host, scheduling)` in `src/civilization/combined-settlement-region.mjs`. The adapter uses the original combined placement and paving receipts and reports a failure before writing if catalog capacity, core functions, plot fit, road connectivity, or draft navigation fail.

Proposed receiving integration. Under the existing world owner, enumerate newly discovered eligible surface regions against the active profile. Pass the current `getWorld`, real storage, `indexedDB`, original lock and write-authority ports, authoritative geography and occupancy observations, and a genuinely production-admitted versioned catalog. Bind the same owner's authority through `ready.place()` and `ready.pave(placementReceipt)`. Read the final paired receipts before exposing placement to the exploration map or registering citizens. Keep the reviewed startup and recovery flow for older reservations. Preserve v53–v55 and older saves. Do not activate on any new profile while CIV1 approval is absent.

Acceptance. Use ordinary New World and map exploration on fresh complete-world seeds. Verify that the map reveals stable site labels only for admitted sites and that ground routes remain reachable both ways under stock controls after cold reopen. Reject stale leases, missing catalog approvals, altered or obstructed draft routes, and natural cave, landmark and shoreline conflicts. Interrupt between construction and paving and confirm the original write owner recovers exactly once. Reopen historical saves without adding a settlement retroactively.

## CIV-UNI-2 Map, actors, economy, quests and institutions

Provide the phase-one placement and paving receipts from the ordinary owner to the existing actor and service adapters. Keep `src/mobs/engine.mjs`, the canonical gameplay transactions under `src/age-of-integration/`, and the existing inventory, Adventure and Religion owners as the sole runtime authorities. Adopt occupation/home/workplace assignments only after both real route directions and original construction are verified. Use the implementation's site identity as a display name in the existing `src/exploration-map.mjs` and navigation catalog via UNI's owner interfaces.

Acceptance. Demonstrate a surface site clear of protected caves and water, one real residence and work commute, one merchant buying/selling and replenishing from a saved workday without repeat credits, one existing Adventure contract and one existing institution in the stock journey. Rerun the historical Saffroncup commute and mixed-receipt tests applicable to the adopted source. On interruption recover the same resident identity, economy, receipts and edited terrain with no duplicate owner.

The original Cinnabar quest ran against the native western Desert town at `civ:surface-v1:-1247:-4:4` in the local game harness. The source adapter accepts this terrain profile only with the exact Cinnabar version in a typed initial town placement. The current stock entry remains limited to its existing approved sources. Before exposing v55 Cinnabar in the ordinary game, admit the town through Builder review and supply its verified placement and paving receipts to the existing town visit and Adventure owners. [Exact quest and map recovery](v55-desert-town-negative1247-cinnabar-quest-browser.json)

The v55 seed 27206 village has eight receipt-bound home assignments. `openCombinedGeneratedVillageCitizens` passes recovered construction and paving receipts to `openReviewedDesertVillageResidents`, which checks the original furnishing at each bed and registers the homes through the existing workplace citizen owner. Chromium registered all eight and restored a native mid-walk schedule. UNI integrated the exact reviewed startup and the resident assets in its v529 and v530 increments. The active budget also covers Redwash and Sunshale. The exact resident scope now opts into the existing unloaded workday scheduler. The closed-game Chromium test advanced the route while the home chunk was unloaded, saved and reopened the same route cursor, and returned the same registered resident to physical motion. The disposable installed build also saved this route while unloaded, restored it offline and grounded the same resident after return. Import the updated residential adapter under the existing owner. [Closed-game proof](v55-desert-residents-unloaded-browser.json) · [Installed unloaded proof](v55-desert-resident-ordinary-unloaded.json) [Home routes](v55-desert-resident-routes.json) · [Assignment plan](v55-desert-resident-plan.json) · [Chromium population](v55-desert-population-browser.json)

## CIV-UNI-3 Common generator and release evidence

The v55 generator correctly refuses seeds without a complete Underworld route or native dungeon binding. CIV accepts its canonical guard. The first arbitrary v55 cohort attempt stopped at an existing Underworld refusal. The geography audit's default v55 cohort uses the three existing proven seeds 27070, 27193 and 27206. UNI's v526 screen verified an additional seed, −757. Its v530 screen and the Civilization twelve-seed screen added no eligible seed. UNI v533 now reports 12 admissible v55 seeds. The independently guard-verified seed −1247 brings the available cohort to 13. Civilization site surveys now cover all 13 seeds with 474 native candidates. Eight local full reports match v534’s independent survey counts and coordinates. [Thirteen-seed matrix](v55-site-matrix.json) Continue receiving-world verification through the existing native owners. Full procedural construction witnesses remain pending. [v533 canonical seed screen](https://github.com/hdog960/Mythwrought/blob/e8e3edac09b2c9b045c9cd75eec4f705d4d52cf4/docs/developer-checkpoints/evidence/2026-12-11/v533-v55-ranked-expanded-cohort.jsonl) · [Seed −1247](v55-seed-negative1247-native.json)

After both owners' increments land, enumerate the added module, source and fixture assets through the existing cache manifest and release checks. Verify clean stock installs on current profiles and previous saves before the physical iPhone landscape and installed offline gates. Civilization has not reserved production CI or deployment.

## CIV-UNI-4 Exact v55 receiving scope

The new seed 27206 village package is in `assets/civilization/seed27206-v55-desert-village/`. It uses the six exact geometry files under `assets/civilization/seed27051-desert-village/`. Native and Chromium placement, paving, lease recovery and the original work routes passed for `civ:surface-v1:27206:-1:-3`. The proposed startup patch adds that exact review under v55 and registers the original Sunshale workday reference. Its scope excludes existing v55 saves without a reservation and newer generator profiles. Apply it only together with the matching release asset registration and UNI's integrated verification. Include `src/civilization/desert-village-residents.mjs` and `assets/civilization/seed27206-v55-desert-village/residents.mjs` in the applicable nonblock release index. [Startup patch](uni-v55-reviewed-startup.patch) · [Stock regional writer](v55-desert-stock-reviewed.json) · [Redwash Chromium commerce](v55-desert-redwash-browser.json) · [Disposable ordinary startup](v55-desert-ordinary-browser.json) · [Installed offline rehearsal](v55-desert-offline-browser.json) · [Stock offline services](v55-desert-offline-services.json)

Acceptance. Test New World under that exact v55 profile, preserve previously selected v55 and v56 saves, complete the paired write exactly once, then check the Redwash counter and Sunshale court through their existing owners. Confirm eight unique residents register, the active limit holds, and the same home workday resumes after a cold save. If the release adopts a newer generator for this site, recalculate the native stages and obtain a new exact scoped approval before registering it there.

## CIV-UNI-5 Stock merchant transactions

The canonical v55 desert scope is installed with exact service positions and eight residential registrations. Canonical v534 mounts and verifies the staffed access. The Civilization receiving adapter exposes `readStaffedCounter(readCitizen)` from `openCombinedGeneratedVillageCitizens` and `openReviewedTownServices`. It admits the original counter only while its exact registered merchant stands grounded at the authored staff tile during the serving phase. Provide the existing creature session’s `citizenStatus` to this accessor under the current world lease. The existing geometric counter reader continues to support the institution observation path. The exact staffed counter also reopened in the disposable offline stock build and refused the neighboring stance. [Installed staffed counter](v55-redwash-staffed-ordinary-offline.json)

Canonical v539 connected Redwash to the stock Adventure quote, inventory and receipt flow. The original receiving owner set the Redwash catalog, valuation and supply terms and keyed them to the exact staffed placement. The offline replay recovered the trade and one supply cycle. Expand ordinary finite production funding and trade coverage as new exact settlement services qualify. [Canonical v539 supply](https://github.com/hdog960/Mythwrought/blob/7e513bf51/docs/developer-checkpoints/evidence/2026-12-11/v539-redwash-stock-supply-browser.json) · [Civilization fixture cycle](v55-desert-redwash-supply-browser.json)

## CIV-UNI-6 Exact v55 Snow receiving scope

Package `assets/civilization/seed27193-v55-snow/` approves six exact original versions at `civ:surface-v1:27193:-8:-5`. The stock regional writer reproduced native placement `ee751bc16e450d5ff91a6ad50ba33f517aa528c909b76848f68c299fc79bc3d8` and paving `73aa1d1787186c50653361d397832de833139605c5c829872208b95f89f36205`. The source pins enable the existing Frostmug and Icetrail adapters when this exact v55 scope is installed. The package reuses the six geometry files from `seed180-snow`. [Approval](v55-snow-cohort-27193-review-record.json) · [Regional writer](v55-snow-cohort-27193-stock-reviewed.json)

UNI adopted the exact registration and Snow workday in v535. [Canonical stock Snow recovery](https://github.com/hdog960/Mythwrought/blob/8dbf678a0a4fd82680c27c490b0829243f22d0d1/docs/developer-checkpoints/evidence/2026-12-11/v535-v55-reviewed-snow-browser.json). The proposed patch applies against its original v531 receiving base. It adds the new catalog to `src/civilization/reviewed-settlement-startup.mjs` and lets the existing explicit `civ-qualification=reviewed-v55` preview select v55 for fresh seed 27193. Keep regular seed 27193 startup and historical v52 saves on their existing profile. Add the new review, catalog and approval packet to the release asset index. This configuration passed the ordinary Snow selection and cold reopening with its origin offline in a disposable 1,002-asset v531 build. The owner recovered six buildings, 552 paving cells, both exact receipts, the Frostmug marker and the exact serving position. The historical save remained byte-identical. The stock creature status also displayed Icetrail's shelter for the same tamed cow after an offline cold reload. The localhost diagnostic supplied only the initial cow. [Stock shelter proof](v55-snow-shelter-ordinary-browser.json) · [Proposed registration](uni-v55-snow-startup.patch) · [Installed offline evidence](v55-snow-ordinary-offline-browser.json)

```sh
node tools/civilization/rehearse-reviewed-v55-browser.mjs RECEIVING_CHECKOUT docs/developer-checkpoints/parallel/civilization/v55-snow-cohort-27193-stage.json.gz --snow --offline --services
node tools/civilization/rehearse-reviewed-v55-browser.mjs RECEIVING_CHECKOUT docs/developer-checkpoints/parallel/civilization/v55-snow-cohort-27193-stage.json.gz --snow --offline --shelter
```

## Rehearse ordinary v55 startup

Create a detached receiving checkout of the verified Civilization source. Apply `uni-v55-reviewed-startup.patch` there. On Windows with automatic line-ending conversion, pipe the tracked patch bytes through `git show HEAD:docs/developer-checkpoints/parallel/civilization/uni-v55-reviewed-startup.patch | git apply -` from a shell that preserves native pipeline bytes. The browser replay uses the normal seed selector and reads the actual placement and paving receipts. For the resident assertion, add this read-only method after `stockRedwashCounter()` in the disposable checkout’s `window.__mythwroughtTest` object in `src/main.mjs`.

```js
stockGeneratedVillageResidents() {
  const candidates = stockSettlement?.citizens ?? [];
  return candidates.filter(({ id }) => id.startsWith('citizen:desert-village:'))
    .map(({ id }) => mobSession?.citizenStatus?.(id)).filter(Boolean);
},
```

```sh
node tools/civilization/rehearse-reviewed-v55-browser.mjs RECEIVING_CHECKOUT docs/developer-checkpoints/parallel/civilization/v55-desert-stage.json.gz
```

For the offline run, add the following existing and new source paths to the receiving checkout’s `SOURCE_ASSETS` in `sw-m5.js`. The six geometry payloads for seed 27051 are already installed from the original release source.

```text
./src/civilization/settlement-identity.mjs
./src/civilization/desert-village-residents.mjs
./assets/civilization/seed27206-v55-desert-village/approvals.json.gz
./assets/civilization/seed27206-v55-desert-village/catalog.json.gz
./assets/civilization/seed27206-v55-desert-village/residents.mjs
./assets/civilization/seed27206-v55-desert-village/review.mjs
```

Use a distinct local release and cache prefix version in the receiving checkout. Run `node scripts/ci/build-stage-cache-manifest.mjs` and repeat with `--check` there. In the Civilization checkout, repeat the Chromium command above with `--offline`. It installs the original worker, disconnects the origin before world creation, and verifies that the same worker serves the cold reload. Add `--services` to visit the Sunshale court and Redwash counter and verify both native workdays through a second cold reopen. Physical-device and canonical release qualification remain with UNI.

## CIV-UNI-7 Creature movement on original cobbles

The v55 Desert city has a player-walkable network of 19 original links. The same cold collision world passed two of those links in both directions using the existing creature controller. Twenty blocked directions reproduced a nearby fit between the owner’s 0.05-block step samples. One native transition allows supported rises of 0.010–0.044 blocks with the same creature body. The original sample sequence skips that interval. Existing world collision and grounded checks reproduce the difference without changing terrain or the actor owner. [Exact street failures](v55-desert-city-32231-all-street-actor-routes.json) · [Collision diagnosis](v55-desert-city-32231-actor-step-diagnostic.json)

UNI owns the shared movement solver. Verify the step search against the attached world, preserving the configured maximum rise, collision sweep and grounded requirement. Then rerun all 19 street links, the Duneflute commute, and the existing actor route suite on the same paved stage. [Exact city stage](v55-desert-city-32231-native-stage.json.gz) · [Original street positions](v55-desert-city-32231-streets.json.gz) · [Duneflute commute](v55-desert-city-32231-original-tavern-commute.json)

A detached rehearsal preserved every original accepted step and tried the midpoint between samples after the original search refused. The proposal applies cleanly to v541. The unchanged city passed all 19 links in both directions and the 203-position Duneflute commute. The 20 indoor home routes produced byte-identical reports. The detached build passed 102 existing creature and Civilization tests. UNI adopted the identical solver in v545, added a direct ledge regression, and reproduced the 19 street links and 203-position commute on the same save. [Canonical v545 evidence](https://github.com/hdog960/Mythwrought/blob/3cf10f63eb37fd21074cd7c1838e1da58a835742/docs/developer-checkpoints/evidence/2026-12-11/v545-civ-creature-step-routes.json) [Proposed patch](uni-actor-step-midpoint.patch) · [Street replay](v55-desert-city-32231-actor-midpoint-all-streets.json) · [Duneflute commute](v55-desert-city-32231-actor-midpoint-tavern-commute.json)

## CIV-UNI-8 Reviewed v550 city residents

The v550 city membership contains 20 original beds and retains both original receipts. The Civilization resident adapter validates the world, both exact receipts and each original bed before it opens the existing workplace scheduler. The v550 test build registered all 20 identities, showed one active actor during the observed commute and saved and reopened the same grounded workday cursor while offline. The scoped source uses three new modules under `src/civilization/`. [City residency replay](v550-civ-reviewed-desert-city-residents-offline.json)

UNI adopted the twenty exact original homes in v552 using the existing village resident owner. v555 opened the Duneflute workday for the original west-bedroom resident and recovered the grounded innkeeper and landmark offline. The v550 entry and browser patches record the earlier disposable integration. [Canonical entry proposal](uni-v550-city-resident-entry.patch) · [Disposable browser probe](v550-city-resident-offline-probe.patch) · [Earlier village replay](v55-desert-village-resident-refactor-browser.json)

## Reviewed Eastern Desert Town resident and tavern integration

The receiving patches apply to canonical v570 `10d7c5117017cc677ab956ae142a0842cd3ad0a0`. The runtime uses the current Eastern placement and paving receipts, checks the exact original Pack 5 ledger and registers 11 verified homes through the shared creature owner. Its observer requires the grounded publican and the precise public floor. The Chromium rehearsal traversed the 182-position home-to-ledger route, refused the adjacent stance and recovered the same staffed workday, town and three Cinnabar receipts offline. The runtime exposes staffed access for UNI’s tavern and commerce owners. [Runtime patch](v570-eastern-saffroncup-runtime.patch) · [Browser probe](v570-eastern-saffroncup-probe.patch) · [Chromium evidence](v570-civ-eastern-saffroncup-workday-rehearsal-offline.json)

Apply both patches in a disposable receiving checkout, use a unique local cache release and regenerate the manifest with `node scripts/ci/build-stage-cache-manifest.mjs`. Set `MW_TOWN_ORIGIN` to the local offline-capable app server and run `node tests/civ-eastern-saffroncup-workday-rehearsal-browser.mjs --east` with Playwright and Chromium available. The runtime patch only adds cache asset paths. UNI owns the release change and canonical adoption.

Canonical v587 now owns the original Eastern publican schedule and staffed access. The incremental commerce patch applies on exact v587 `198166132aa4863b6c178f83994f4f00481fe534`. It uses the existing Adventure trade owner and original Saffroncup terms, plus the current counter witness and the publican’s saved completed-cycle count. The separate v570 commerce rehearsal verified two purchases, one sale and exact cold recovery. [v587 commerce patch](v587-eastern-saffroncup-commerce-runtime.patch) · [Buy, sell and offline recovery](v570-civ-eastern-saffroncup-commerce-rehearsal-offline.json)

## Eastern Desert Town street watch

The west-bedroom resident from the commissioned Eastern Town walked all 68 positions between the verified bed and the west watch post in both directions through the v587 creature engine. The proposed workday requires the original bed, paired town receipts, grounded route and eight original cobbles at the watch post. It reuses the registered resident and the shared street guard alert. [Native work route](v587-eastern-west-bedroom-guard-native.json)

The combined source proposal includes the Eastern trade binding and the street watch under exact canonical v593 `d245e6aeab5dd3116aeb7a8d4a5d7d3a635c5c4c`. Both the runtime and browser patches passed the exact-base apply check together. In a disposable release, apply both patches, choose a unique local cache release, and regenerate and check the manifest with `node scripts/ci/build-stage-cache-manifest.mjs`. Set `MW_GUARD_ORIGIN` to the local offline-capable release origin and `MW_GUARD_REPORT` to the report path, then run `node tests/civ-eastern-saffroncup-street-guard-browser.mjs`. The browser rehearsal covers the original 11 resident identities, grounded guard workday, cold recovery, existing town guard warning and the paired town receipts. Canonical adoption and the browser result are pending. [Combined runtime patch](v593-eastern-saffroncup-guard-and-commerce-runtime.patch) · [Browser test patch](v593-eastern-street-guard-browser.patch)

Canonical v598 adopted Eastern trade through `openStockSettlementCommerce`. The v598 guard proposal preserves that integration, and the separate workday supply proposal forwards the original publican's saved cycle to the shared replenishment owner. Both incremental patches passed the apply check together on canonical v598 `149febff4446fb3ffc06a7dd45447764cde40628`. The combined installed receiving rehearsal passed both features. Canonical adoption remains open. [Canonical trade comparison](v598-eastern-saffroncup-commerce-source-comparison.json) · [v598 guard patch](v598-eastern-street-guard-runtime.patch) · [Original workday supply patch](v598-eastern-saffroncup-workday-supply.patch)

The isolated owner replay combined the exact v598 cold merchant record with the native publican's completed workday. It recorded one replenishment across two concurrent refreshes and reopened it offline. The disposable v581 and v598 installed replays separately followed the real publican through home, the next stocked shift and offline receipt recovery. To exercise the v598 receiving patch, apply its supply runtime and test patches in a disposable v598 checkout, regenerate the private cache manifest, set `MW_TOWN_ORIGIN` and `MW_TOWN_REPORT`, and run `node tests/civ-eastern-saffroncup-supply-browser.mjs --east --supply-only`. [Isolated supply proof](v598-eastern-saffroncup-supply-ledger-proof.json) · [v581 installed proof](v581-civ-eastern-saffroncup-installed-supply-rehearsal.json) · [v598 installed proof](v598-civ-eastern-saffroncup-installed-supply-rehearsal.json) · [v598 supply browser patch](v598-eastern-saffroncup-supply-browser.patch)

Both runtime and browser patches apply together to receiving checkpoint `273fe281c5ebbec90e588c141739b49b9e9ba1ff`. After applying the guard runtime and browser patches on a disposable checkout, regenerate the private cache manifest, set `MW_GUARD_ORIGIN` and `MW_GUARD_REPORT`, and run `node tests/civ-eastern-saffroncup-street-guard-browser.mjs`. The test permits the active guard to save while warning from the pinned west post. It verified the original resident and exact watch workday offline and the player-facing warning after reopening. [v598 guard browser patch](v598-eastern-street-guard-browser.patch) · [Installed street-watch proof](v598-civ-eastern-street-guard-installed-rehearsal.json)

## Garden-Court treatment on the ordinary world health owner

The Garden-Court clinic now exposes a treatment capability pinned to its original staffed examination floor. The existing `createPlayerTreatment` adapter handles validation, durable treatment, recovery and duplicate refusal. The new receiving patch includes the reviewed clinic actor and applies to exact v566 `26fd260182353e3c8d0128199944c1823a944fcb`. UNI can supply its current world health transaction scope, actor ID and patient presence check through `createTemperateTreatment`. Route `civ:garden-court-aid` through the existing owner’s guarded commit and refresh the current health projection after a successful treatment. The browser probe uses an isolated patient record alongside the original stock town. [Runtime patch](v566-garden-court-treatment-runtime.patch) · [Browser probe](v566-garden-court-treatment-probe.patch) · [Cold receipt evidence](v566-civ-garden-court-treatment-rehearsal-offline.json)

Apply both patches in a disposable v566 checkout, use a unique local cache release and rebuild the manifest. Set `MW_TEMPERATE_ORIGIN` to the local app server and run `node tests/civ-temperate-town-clinic-rehearsal-browser.mjs` with Playwright and Chromium. The expected result is one 93-to-100 treatment receipt only from the original floor, an unchanged damage cooldown, full-health refusal and byte-identical cold recovery.

Canonical v581 added the reviewed healer and librarian. Its incremental patch exposed the verified treatment factory alongside the staffed witness and applies to exact v581 `7c4ece0ddc4d86d6f8b5229b3bd9f0a86d4959b4`, including with the Eastern Saffroncup proposal staged first. [v581 receiving patch](v581-garden-court-treatment-runtime.patch) · [v566 treatment verification](v566-civ-garden-court-treatment-rehearsal-offline.json)

UNI commissioned the Garden-Court treatment in canonical v590 through the ordinary-player world health owner. Reproduce the integrated flow on `96c616b6d74c27043830f1f7dc9950e8b3bef734` with `node tests/civ-reviewed-v55-temperate-town-browser.mjs --healing` and `MW_TEMPERATE_ORIGIN` set to the offline-capable local exact release server. The published run verified one exact clinic treatment and preserved the damage cooldown, adjacent and full-health refusals, original town and cold health record. Healthcare outside the reviewed Temperate Town scope still needs its own native and ordinary-world evidence. [Receipt comparison](v590-garden-court-treatment-source-comparison.json) · [Integrated test evidence](https://github.com/hdog960/Mythwrought/blob/96c616b6d74c27043830f1f7dc9950e8b3bef734/docs/developer-checkpoints/evidence/2026-12-12/v590-garden-court-treatment-combined-browser.json)

The original Avalanche hospital now has a leased native placement and cold movement evidence on a current v55 Snow town candidate. Its verified treatment stance is `[1792,11,−2021]`. The older Avalanche fixture leases a v45 receipt and private civilization health state. A v55 stock binding needs commissioning of the new Snow placement, the original staffed witness and the existing ordinary-world health transaction owner. Reproduce the scoped native rehearsal with `node tools/civilization/audit-v55-avalanche-hospital.mjs BUILDER_CHECKOUT`. [Avalanche hospital native proof](v55-snow-town-27206-avalanche-hospital-native.json)

The same audit accepts `--paired-library`. It reopens the original library and hospital together and checks both directions of their 397-position natural footpath. The site remains a two-building candidate for the required twelve-plot town layout. [Paired Snow institutions replay](v55-snow-town-27206-avalanche-library-native.json)

## Native approach support

The native Forest house 003 replay exposed a duplicate stone write where its doorstep fell on the planned footing. The receiving patch subtracts cells already supplied by the footing. Its focused test exercises the original placement writer, and the exact native replay no longer hits an occupied approach. The original Pack 3 budget still refuses the house at all 90 construction poses. The patch applies to canonical checkpoint `106ec706f`. [Receiving patch](civ-native-footing-approach-support.patch) · [Native replay](v55-enchanted-town-28473-footing-support-replay.json)

## Mountain wall source evidence

The first v55 Mountain city centers are proven native terrain candidates. The three exact original medium wall sources declare openings and omit physical gate assemblies. The existing Builder planner requires those cells for its original occupancy and clearance checks. A source-bound gate assembly record from the original Builder data is needed for native wall placement. [Wall 1 source](v55-mountain-wall-technical-1.json) · [Wall 2 source](v55-mountain-wall-technical-2.json) · [Wall 3 source](v55-mountain-wall-technical-3.json)

The exact catalogue also has 15 small city walls across the five biomes. All 15 have original foundations and two declared openings. Each requires an original physical gate assembly record before the same planner can qualify its clearance and entrances. [Small-wall source inventory](v55-original-small-wall-source-survey.json)

The complete archive inventory authenticated all 45 original wall digests and their pinned producer blobs. The three medium and four large sources with full gate assemblies provide 15 physical opening witnesses across all five biomes. The 38 other wall versions still need their original assemblies from the Builder owner. Reproduce with `node tools/civilization/audit-original-wall-gates.mjs BUILDER_CHECKOUT all --archive=GEOMETRY_ARCHIVE`. [Complete gate inventory](v55-original-builder-wall-gate-inventory.json)

## Reproduce focused evidence

The partial native Desert town network on seed −1247 has both original Redwash branches and 161 cobbles. The existing road writer preserved the steep natural thresholds and cold-recovered the same network, residence and merchant receipts. [Network stage](v55-desert-town-negative1247-ne-network-stage.json.gz) · [Stock Chromium proof](v55-desert-town-negative1247-ne-network-browser.json)

```sh
node --test tests/civ-settlement-composition.test.mjs tests/civ-settlement-identity.test.mjs tests/civ-village-connection.test.mjs tests/civ-site-survey.test.mjs tests/civ-settlement-roster.test.mjs tests/civ-plot-surface-kind.test.mjs
node tools/civilization/audit-reviewed-builder-coverage.mjs BUILDER_CHECKOUT
node tools/civilization/audit-reviewed-builder-coverage.mjs BUILDER_CHECKOUT --receiving=V590_CHECKOUT --fixture-materials
node tools/civilization/audit-settlement-catalog-offer.mjs BUILDER_CHECKOUT
node tools/civilization/audit-city-actor-step.mjs CITY_STAGE ACTOR_STREET_REPORT
node tools/civilization/audit-original-schoolhouse-workday.mjs BUILDER_CHECKOUT SCHOOLHOUSE_STAGE SCHOOLHOUSE_REPORT
node tools/civilization/audit-craft-placement-budgets.mjs BUILDER_CHECKOUT desert 10
node tools/civilization/audit-craft-placement-budgets.mjs BUILDER_CHECKOUT enchanted-forest 10 > LUMBERYARD_BUDGET
node tools/civilization/audit-original-desert-workshop.mjs BUILDER_CHECKOUT 32050,2,-4 r3:lumberyard:enchanted-forest:small:1 --budget=LUMBERYARD_BUDGET
node tools/civilization/audit-city-catalog-path.mjs BUILDER_CHECKOUT BOUNDED_TOWN_DIR --desert-town --lease --native-report=TOWN_REPORT --admission-report=TOWN_INTAKE --candidate-sheet=UNSIGNED_CANDIDATES
node tools/civilization/audit-city-catalog-path.mjs BUILDER_CHECKOUT BOUNDED_TOWN_DIR --native-town --lease --native-report=TOWN_REPORT --admission-report=TOWN_INTAKE --candidate-sheet=UNSIGNED_CANDIDATES --street-routes=TOWN_STREETS
node tools/civilization/audit-village-plot.mjs BUILDER_CHECKOUT --v55-seed=27206 --building=r1:house:desert:small:015 --rank-native-plots --replay --stage=HOUSE_STAGE
node tools/civilization/audit-site-distribution.mjs --current-alpha
node tools/civilization/audit-site-distribution.mjs --current-alpha --seed=-757
node tools/civilization/audit-wall-perimeter.mjs BUILDER_CHECKOUT --v52-site=7,-8 --all-center-positions
node tools/civilization/audit-wall-perimeter.mjs BUILDER_CHECKOUT --v52-site=7,-8 --outer-district
node tools/civilization/audit-wall-perimeter.mjs BUILDER_CHECKOUT --v55-site=27206,-3,-1 --outer-district
node tools/civilization/audit-settlement-survey.mjs BUILDER_CHECKOUT --generated-desert-intake --current-alpha --generated-region=-1,-3 --natural-layout --native-stage=STAGE --leased-write --paved-road --retain-natural-approaches
node tools/civilization/audit-city-housing.mjs BUILDER_CHECKOUT STAGE NATIVE_REPORT --village --routes > HOUSING_REPORT
node tools/civilization/audit-city-housing.mjs BUILDER_CHECKOUT TOWN_STAGE TOWN_REPORT --town --routes > TOWN_HOUSING
node tools/civilization/audit-city-resident-routes.mjs TOWN_STAGE TOWN_HOUSING --town
node tools/civilization/audit-city-resident-routes.mjs TOWN_STAGE TOWN_HOUSING --town --street-routes=TOWN_STREETS --all-streets
node tools/civilization/audit-city-commute.mjs BUILDER_CHECKOUT EAST_TOWN_STAGE EAST_TOWN_HOUSING EAST_TOWN_STREETS --surveyed-tavern=r1:tavern:desert:medium:001 > EAST_TOWN_COMMUTE
node tools/civilization/audit-native-town-tavern-workday.mjs EAST_TOWN_STAGE EAST_TOWN_COMMUTE
node tools/civilization/audit-native-town-tavern-workday.mjs REVIEWED_CITY_STAGE DUNEFLUTE_COMMUTE
node tools/civilization/audit-city-institutions.mjs BUILDER_CHECKOUT TEMPERATE_TOWN_REPORT TEMPERATE_TOWN_STAGE
node tools/civilization/audit-athenaeum-librarian.mjs BUILDER_CHECKOUT TEMPERATE_TOWN_STAGE --native-town=TEMPERATE_TOWN_REPORT
node tools/civilization/audit-city-resident-routes.mjs STAGE HOUSING_REPORT --village > MOB_REPORT
node tools/civilization/plan-city-residents.mjs STAGE HOUSING_REPORT --village --mob-report=MOB_REPORT
node tools/civilization/audit-supported-town-layout.mjs BUILDER_CHECKOUT --v55-mountain-town --rank-mountain-plots --stage=MOUNTAIN_STAGE > MOUNTAIN_REPORT
node tests/civ-closed-game-browser.mjs --mountain-town=MOUNTAIN_STAGE --mountain-town-evidence=MOUNTAIN_REPORT --supported-residences
node tests/civ-closed-game-browser.mjs --surveyed-village=STAGE --surveyed-evidence=NATIVE_REPORT --placement-identities --surveyed-redwash
node tests/civ-closed-game-browser.mjs --surveyed-village=STAGE --surveyed-evidence=NATIVE_REPORT --placement-identities --surveyed-village-residents
node tests/civ-closed-game-browser.mjs --surveyed-village=STAGE --surveyed-evidence=NATIVE_REPORT --placement-identities --surveyed-redwash-restock
node tests/civ-closed-game-browser.mjs --surveyed-village=TOWN_STAGE --surveyed-evidence=TOWN_REPORT --placement-identities --generated-cohort-recovery --native-town-visuals=CAPTURE_DIR
node tests/civ-closed-game-browser.mjs --surveyed-village=ALTERNATE_CITY_STAGE --surveyed-evidence=ALTERNATE_CITY_REPORT --placement-identities --desert-city-cinnabar-quest
node tests/civ-closed-game-browser.mjs --surveyed-village=WEST_TOWN_STAGE --surveyed-evidence=WEST_TOWN_REPORT --placement-identities --native-town-visuals=CAPTURE_DIR --surveyed-cinnabar-quest
node tools/civilization/audit-v55-icetrail-shelter.mjs docs/developer-checkpoints/parallel/civilization/v55-snow-cohort-27193-stage.json.gz
```

[Canonical coordination register](https://github.com/hdog960/Mythwrought/blob/dff44816e7a11e2ef3a372c9bba46e3530e0872e/docs/developer-checkpoints/parallel/README.md) · [Integration discussion](https://github.com/hdog960/Mythwrought/pull/564)

## Native Mountain terrain in the creature owner

The v55 creature collision reader returned unknown for native Alpine slate (504) and Mountain terrain block 502 at the two Stonebridle road endpoints on seed 28473. The player already used the original Mountain geometry there. Failures on the same save also occurred beside unrecognized terrain 500 at two cobble transitions. Use the existing usesMountainV8Terrain capability to expose the original Mountain descriptors to the creature reader.

After the patch all seven focused geometry tests passed. The exact v598 rehearsal passed both directions of the 112- and 227-position routes on seed 28473 and retained both seed −757 streets. Both controllers passed the 110- and 103-position routes to the original stalls in both directions on seed −757. The same owned cow and horse recovered at both sites. The development trials retained all paving and original terrain.

Apply the patch and run node --test tests/mob-ecosystem-current-mountain-v8.test.mjs. With the CIV tools available, use audit-v55-stonebridle-shelter.mjs with the connected bundle, original geometry and --connected=28473 or --connected=-757. Run audit-v55-stonebridle-stall-commutes.mjs with the −757 bundle and the same geometry. The patch applied to canonical checkpoint 72bcfe54d. [Receiving patch](civ-v55-mountain-creature-owner.patch) · [Native rehearsal](v55-stonebridle-mountain-creature-owner-rehearsal.json)

## Mountain market, bakery and shop sources

The pinned material audit reproduced missing authored Pack 5 variants on every original Mountain market-square source. The 12 affected exact versions have no existing tested placement contracts. Request original fixture variants and exact placement evidence from the Builder source owner. The nine material-resolved bakeries and shops either exceed the existing Manual 1/4 cell limit or exceed the Pack 3 chunk limit in every tested north-facing alignment at heights 4 through 22. Retain the original structures and existing runtime limits while reviewing author-compatible material ownership. Reproduce with node tools/civilization/audit-v55-mountain-commerce-sources.mjs BUILDER_CHECKOUT GEOMETRY_ARCHIVE. [Exact Mountain source findings](v55-mountain-commerce-sources.json)

## Ordinary v55 resident headroom above the legacy surface

Both Stonebridle trials have four exact authored beds. On seed 28473, the higher home stands at feet Y19 and the actor body extends into Y20. The legacy creature section selector rejected both authentic home routes at the initial grounded check. The receiving patch opts the ordinary v55 creature host into the original physical section selector and pairs it with the matching streaming chunk key. Existing Frontier and legacy options retain their own behavior.

The native rehearsal preserved both saves and verified all eight authored bed routes in both directions with the proposed live host. Each site now has a four-resident source plan backed by the exact bed variants, rotations, grounded routes and stage digests. Both remain bounded three-plot trials. Run node --test tests/mob-v55-physical-height.test.mjs after applying the patch. Rehearse with audit-city-resident-routes.mjs and --physical-sections on the exact housing and paving records. [Receiving patch](civ-v55-physical-mob-sections.patch) · [Native home proof](v55-stonebridle-physical-height-residents.json)

The two native Mountain towns use the real functional offer and both report missing market and craft. For the latter, all 93 original craft versions were checked across footing heights 4 through 22. Original material variants and unchanged owner limits blocked every tested source. The earlier altitude-10 report was reproduced exactly. Resolve at least one original craft contract and one exact market fixture through the existing Builder and receiving owners before rerunning full Mountain town qualification. [Native catalog proof](v55-mountain-town-functional-offer-dependencies.json)
