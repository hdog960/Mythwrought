# Business recovery snapshot

Qualified base `050646c0a737aba6f182b4a83884fc9b442dcfb3`, sequence 1238. Exact v1190 game commit `d9182d163a69314233393bfe40a0ce3b0934c102`. This snapshot has no writer, settlement admission or release authority. Fetch this ref only as recovery evidence. Acquire the canonical writer lease before applying any reviewed changes.

The changed City tooling derives public routes from the actual paved stage, reuses confirmed street links, and drives the stock controls for commerce, original civic and educational Journal actions, the original temple, the bathhouse, map discovery and cold recovery. Syntax checks passed. Native City visitation reached the road, market, bookshop and bathhouse. Its authored blacksmith has a half-height sill. The route tool now reuses the exact canonical entrance witness, including the half-height threshold. The replay reached all original City service approaches, the forge, council and library rooms, and temple using current native movement in both directions. `mythwrought-v1190-sunford-city-services-canonical-entrance-native.json` pins the native routes and the exact City stage. The installed full City journey remains open. The earlier arrival `[10179,9,-1103]` occupied an original residence. The authenticated clear replacement is `[10195,6,-1105]` within normal stock activation range. No whole City acceptance exists yet.

This snapshot includes authenticated source batch reports, the last immutable 300-version journal, both native Snow housing batches and their authenticated transfer payloads. The second native Snow cohort found four passing and three classified failures among seven original houses. A deterministic packet prepared two more compatible versions using existing installed evidence. Three other candidates need the six roof cases in `snow-required-roof-plan.json`. Neither the preflight packet nor any unfinished roof estimate raises the production count.

The independent Desert Town has native foundation, road, residence and public service evidence in the qualified base. This snapshot carries the native 5,130-position approach and partial stock walking report. Its incomplete walk is evidence only. Recreate it through the stock New World path on the same v1178 release if the old browser profile is unavailable. There is no requirement to access Business's browser, commands or file system.

## Reproduce from a clean checkout

Use the existing cross-Codex continuity setup for Node 24, the frozen Builder checkout, Chromium and Playwright. All commands are from the root of the detached recovery tree. `work` must be a new writable scratch directory. Serve the exact qualified v1190 package on the loopback origin set in `VEILREACH_ORIGIN`. Current test scripts can come from this recovery tree; the game remains the canonical tested package.

```bash
record=docs/developer-checkpoints/recovery/2026-12-14-business-1236
city=docs/developer-checkpoints/evidence/2026-12-14/ordinary-sunford-city-v1188-full-native-draft.json.gz
paved=docs/developer-checkpoints/evidence/2026-12-14/ordinary-sunford-city-v1188-native-construction-and-paving.json.gz
site=civ:surface-v1:1775983142:13:-2
work=$(mktemp -d)
CIV_ORDINARY_ARRIVAL_ONLY=1 CIV_ORDINARY_CLEARANCE_DRAFT="$city" \
  node tools/civilization/audit-ordinary-surface-route.mjs "$work/arrival.json" --generator=mythwrought-world-ascension-v56 "$site" 2
node tools/civilization/audit-ordinary-desert-village-journey.mjs "$work/city-services.json" "$paved" "$city" "$work/arrival.json"
node tools/civilization/audit-ordinary-surface-route.mjs "$work/city-approach.json" "$city" "$site"
CIV_ORDINARY_REPLAY_RANDOM_DRAW=1775983142 CIV_ORDINARY_CHROMIUM_PROFILE="$work/city-profile" \
  CIV_ORDINARY_RANDOM_REPORT="$work/city-world.json" node tests/civ-ordinary-random-world-browser.mjs
# The stock explorer currently reads native draft JSON directly.
gzip -dc "$city" > "$work/city-draft.json"
CIV_ORDINARY_CHROMIUM_PROFILE="$work/city-profile" CIV_ORDINARY_RANDOM_REPORT="$work/city-world.json" \
  CIV_ORDINARY_NATIVE_DRAFT="$work/city-draft.json" CIV_ORDINARY_BATCH_WALK=1 \
  CIV_ORDINARY_STOCK_APPROACH="$work/city-approach.json" CIV_ORDINARY_CITY_SERVICES="$work/city-services.json" \
  CIV_ORDINARY_EXPLORATION_REPORT="$work/city-installed.json" node tests/civ-ordinary-random-world-explore-browser.mjs
CIV_INDEXED_ROOF_BATCH="$record/snow-required-roof-plan.json" CIV_INDEXED_ROOF_RELEASE=20261214-ordinary-city-catalog-cache-rc1 \
  CIV_INDEXED_ROOF_REPORT="$work/snow-roof-installed.json" node tests/civ-indexed-snow-roof-browser.mjs
node tools/civilization/merge-original-building-architecture.mjs "$BUILDER_CHECKOUT" \
  assets/civilization/ordinary-desert-production/production-approvals.json.gz "$work/architecture.json.gz" "$record"/census-source-reports/*.json.gz
```

An earlier compatible overland proof for the same exact world and region can optionally be passed as the fourth positional argument to `audit-ordinary-surface-route`. The tool validates both directions on the current original terrain. If the target changed, it can retain an authenticated prefix and find the necessary suffix. Preserve any completed newer route, Snow installed report, or Town report on a later checkpoint or recovery reference.

The focused City road and settlement composition tests passed after making the existing canonical entrance route reusable. The Installed Snow roof batch is checkpointed at the last saved report. `CIV_ORDINARY_ROUTE_JOURNAL` optionally resumes rejected terrain edges for an exact matching world, terrain, tool and runtime. Its results grant no installed credit.

## Additional completed evidence and pending boundaries

All six original Snow roof sections now pass installed rendering, unchanged cells and exact offline save recovery. The five-version next production packet reproduced byte for byte with decision SHA-256 `94ca8bce12bb53f45fd67873967a7c3eb4c242a6e31bd290e17ac206d0a025af`. Exact v1192 entered stock offline catalog verification with 1,461 assets and cache-manifest SHA-256 `5e4f57095435ad8c47bb4d3fc63487c35e01b98af0d0f667962af2a369b59c10`. Keep the production count at 168 until the separate stock check passes and the canonical decision is published.

The canonical Forest cohort command `node tools/civilization/audit-ordinary-village-cohort.mjs REPORT enchanted-forest 4 58 --production --count=6` reached four natural six-plot sites and all refused. The attached report identifies the surface and clearance failures. A separate native near-spawn Desert City survey uses `node tools/civilization/audit-ordinary-village-cohort.mjs REPORT desert 1 0 --production --class=city --seed=-1763390187 --region=0,-1 --count=20`. Its ordinary v120 center is `[390,10,-305]`. This is a test seed under the standard world flow and does not change world generation.

To reproduce the five-version Snow packet from the pinned Builder and the prior canonical v1190 catalog, use the two native housing reports and the three installed roof reports as follows.

```bash
node tools/civilization/pack-residential-family-production.mjs "$BUILDER_CHECKOUT" \
  assets/civilization/ordinary-desert-production "$work/snow-packet" \
  "$record/mythwrought-v1184-pending-snow-original-housing-native.json" \
  "$record/mythwrought-v1190-final-uninspected-snow-housing-native.json" \
  --indexed-roof-evidence=docs/developer-checkpoints/evidence/2026-12-13/ordinary-snow-medium-indexed-pack3-installed.json \
  --indexed-roof-evidence=docs/developer-checkpoints/evidence/2026-12-14/original-mountain-v1178-indexed-roof-cohort-installed.json \
  --indexed-roof-evidence="$record/mythwrought-v1190-snow-required-roof-installed.json"
```

Copy the verified catalog, approved version records, receiving declarations and five housing payloads into their existing production paths, generate the new cache manifest, and run the stock RPG catalog test. The v1192 test sets `CIV_ORDINARY_CATALOG_DECISION` to the packet decision and uses the stock New World test shown earlier. Optional overland checkpoint compaction remains a native experiment. It verifies candidate direct legs in both directions and publishes a compact stop list only if the whole compact path passes both directions. The installed runner will use it only if it reduces the stop count.

### Current source and pending experiments

Canonical sequence 1238 at `050646c0a737aba6f182b4a83884fc9b442dcfb3` admits all five Snow versions in the exact stock v1192 release. Its catalog now contains 173 qualified originals. That immutable receiving head supersedes the earlier pending Snow note in this recovery file. The untouched full settlement ledger is 11 Villages, two Towns, zero Cities, five combinations and seven independent seeds.

The first near-spawn Desert City candidate on seed −1763390187 reached all required role categories and 16/20 original placements, with 20/32 residents. It refused the incomplete settlement. The full diagnostic is attached. For the next independent near-spawn City run `node tools/civilization/audit-ordinary-village-cohort.mjs REPORT desert 1 0 --production --class=city --seed=-1474307152 --region=-1,-1`. For a materially different Forest comparison run `node tools/civilization/audit-ordinary-village-cohort.mjs REPORT enchanted-forest 1 0 --production --seed=-1995794652 --region=3,0 --count=6 --forest-district-search` using the existing optional bounded district survey. These operations grant no strict acceptance credit.

The optional scoped Cinnabar runner can cold-continue only when its receipt, release and installed citizen identities match the earlier attempt. See `tests/civ-desert-city-cinnabar-browser.mjs` and provide `CIV_CITY_CINNABAR_RESUME` with that attempt's report. A clean recovery instead starts a new profile using the exact placement and paving and omits the resume flag. The attached intermediate result observed the original vendor travelling and staffing the counter. Full delivery, purchase and whole ordinary City acceptance are still pending. The newer Town report preserves authentic grounded waypoints as progress evidence. Use the independent native approach for a fresh journey on a clean profile.

### Scoped market, Forest source contracts and Town progress

The scoped Cinnabar replay completed a staffed delivery, 120-coin Threshed Grain purchase and exact cold recovery for the original City stage. It reopened 39 original registered residents and staff with matching placement, paving and commerce ledger. For strict ordinary City acceptance, still complete the actual overland approach and all live services from the original world spawn. The exact installed source is v1190 and the old scope is described above. The active second near-spawn City remains a native candidate only.

The bounded wider Forest survey matched four of six original plots under both exact clearance implementations. The three fresh native source contracts prove the original routes in Elderwillow’s bathing rooms, Briarhall’s curing barn and the four stalls of Mosswick. The authenticated geometry transfers are adjacent to the evidence report. Canonical v1194 intake should add exact original worker and shelter declarations, confirm them through the existing owners and qualify on authentic generated terrain before making catalog admission decisions. `node tools/civilization/qualify-original-building-families.mjs "$BUILDER_CHECKOUT" REPORT --selected-hearth-services --compact-pack1 --cohort --sources=r1:farm-barn:enchanted-forest:large:001,r1:stable:enchanted-forest:medium:004,r1:bathhouse:enchanted-forest:large:001` reproduces the route qualification once the canonical tooling is received.

The Town route compaction check recovered the same bidirectionally verified 5,130 positions and published no shorter stock checkpoint set. Continue the original installed route. The latest partial Town report remains in this recovery tree as progress evidence and can be reproduced from the original stock genesis, the exact original v1178 private package and the native walk.

### Builder reconciliation cohorts and long City route

Canonical sequence 1240 at `1d61d5800e746c2b7a1fbc092c72f5bc044cb9f3` contains the full source-pinned Builder reconciliation and the exact 174-building stock v1196 result. The two 29-design inn batches are complete and attached. Their four native passes retain separate original rooms and reception fixtures. The earlier two compiled-version source refusals have been reconciled against their immutable producer and cell signatures. With the attached qualifier correction, both reached the existing roof section checks and refused the current mesh budget. The report with the two exact results supersedes those initial source-provenance diagnoses. The four compatible compressed source transfers are included. Ridgekettle’s exact shared native lodging result reused its transfer and is attached. It still requires the separately published installed catalog check before admission credit.

The former City arrival search refused 24 terrain edges and used an unsafe endpoint. The portable journal here instead records 22 reproduced refusals and 3,411 retained grounded movement positions toward the actual safe arrival `[10195,6,-1105]`. Run the attached route tool with `CIV_ORDINARY_ROUTE_ATTEMPTS=72` and a writable copy of the gunzipped journal in `CIV_ORDINARY_ROUTE_JOURNAL`. The journal pins the exact v1192 cache manifest from detached recovery ref `/1240` at `8570ebbca5d33e07de97e9a31a11d0cd7541aef7`. Use that manifest with the updated route tool when resuming from newer receiving shells. A refusal and a retained prefix grant no acceptance. Every route still needs complete current physical movement in both directions and the exact stock journey. Resume the independent Town from its authenticated native route and stock genesis if its profile is unavailable.

## v1198 workday and livestock cohorts

Canonical sequence 1241 is `59b40f1a1f3185cdf0ce03d77fad96cf2334e3d6`. It carries exact v1198 Ridgekettle production and 175 approved sources. The 22 Desert barns and bathhouses and 17 Snow and Temperate shelter checks each reopened exact frozen source versions. Eight Desert variants now also have a machine-derived owner binding and exact grounded workday, with nine transfer reads and zero archive reads on the final pass. Their original roles and routes are stored in the version-specific report and the associated portable geometries are under `v1198-hearth-transfers/`. These versions still need the applicable runtime material and installed terrain/owner evidence. The ordinary ledger is 11 villages, two towns, and zero cities across five combinations and seven seeds.

The independent Desert Town has the full 2,561 stops from its original stock spawn and confirmed exact placement and paving with 20 registered residents and staff. The partial service run remains outside the ordinary acceptance ledger. The bounded Sunford City journal now retains a successful forward walk to the exact goal and additional reverse-walk diagnostics. Reuse its exact runtime basis and route reader for continuation, not the later catalog manifest.

The experimental Pack 3 cull tested five actual large inns across all five biomes at 48 sampled alignments each. Removing every whole original opaque contact face produced no change in the best limiting section ratio and no newly eligible alignments, even before the global overlay cell check. The prototype is included only for reproduction as `mythwrought-roof-contact-comparison.mjs.gz` and was not added to the installed runtime. Restore it to a disposable location, update the two absolute workspace constants for the new checkout, and pass the same five source IDs from the result report.

## v1200 private two-version Hearth candidate

Canonical sequence 1242 is `3a702ee2738fda74d876b17a540cc052907b2d2c` with 175 admitted originals. The private v1200 candidate adds exact Datewind and Amberstep versions in an offline stage with manifest SHA `e122c6f89f94ce53703a9a0f0a388d4105e00a9798badc3f5f9bf47a42c3f96a`. Extract `v1200-private-hearth-candidate-files.tar.gz` into a disposable worktree at that exact canonical basis. Run `node scripts/ci/build-stage-cache-manifest.mjs --check` and materialize the private stage with the repository helper. The stock test uses `tests/civ-ordinary-random-world-browser.mjs`, the attached packet decision and `CIV_ORDINARY_REPLAY_RANDOM_DRAW=1518278573`. Use a clean browser profile and a local loopback origin.

The terrain reports and exact cold per-source placement stages are paired by original file name once decompressed. Both compatible versions passed two independent naturally generated terrain sites with the existing original workplace owner. The other two compact layouts retained their actual terrain failures. The original materials and shared stock worker actions match the already installed Copperfold control. Until the exact stock candidate passes and is published, retain the 175 canonical count. The ordinary Town preserved Redwash, Cinnabar and lumberyard results in its partial service trace. Await the rest of the installed journey and cold evidence before counting that site. The ten original doorway compatibility specimens retain exact compressed source payloads in `doorway-transfers/` for follow-up without another archived geometry read.

## First ordinary City stock exploration and six-pen shelter receiver

Canonical checkpoint 1244 is `1de509b26b037c07761c151d4054fdf6dc0e0ffa`. It preserves the verified 177 original admissions, 11 villages, three towns, zero cities, five combinations and seven seeds. Its document links to a complete bidirectional 10,491-position City route under the original movement and unmodified terrain. The separate compact-walk experiment reopened and reused that full route. Its attempt took 321.415 seconds and produced no qualifying shorter course. Use the normal stock stop order and the full canonical original route. The stock City browser follows the normal grounded inputs and its current prefix is archived here. Its incomplete journey earns no City acceptance. The original stock world creation and City service fixture from the prior sections remain applicable.

Restore `v1202-private-six-pen-shelter-candidate.tar.gz` to a disposable checkout of 1244. The candidate binds the original Frostbarrow and Thistleford six-pen stables to the current animal shelter owner. The authenticated native source reports verify all six original pens and their two genuine independent terrain mounts. Its stock fixture and stage qualification remain open. The scoped paired terrain commands use `tools/civilization/audit-original-city-service-terrain.mjs` with `--regional-shelters=NATIVE_REPORT` and the matching `--geometry-directory=TRANSFER_DIRECTORY`. The Snow case uses seed 1518278573 with v120 region `-1,3`. The Temperate case uses seed -1828312652 with v120 region `2,0`. Each passes one exact original candidate ID as the final argument. Preserve the naturally sampled terrain and existing actor contracts. The candidate has no new catalog or settlement credit. The Sunford medium wall report checked 37,636 original alignments under its frozen maximum surface rise and foundation rules and found no compatible placement.

## Recovered empty Pack 2 road compatibility and scoped shelter candidates

The exact Thistleford and Frostbarrow terrain stages recover their original foundations, routes, canopy and floors. The road owner now follows the existing materializer's rule that a missing Pack 2 save can match an empty Pack 2 snapshot. Both exact roads then passed without surveying either landscape again. The attached v1206 candidate also keeps an intact Snow animal shelter usable when no staffed workplace is present in an already known settlement. Thistleford passed the real stock taming and Stay controls and reopened the same owned animal offline. Its reusable approved-candidate packet is included. Complete Frostbarrow's exact stock test, assemble both source-specific decisions and verify the final catalog before recording any new canonical admissions. The existing 177 admissions remain canonical.

The nine exact original Desert City walls passed grouped gate geometry in their existing shared records. Their bounded Sunford flat-bearing comparison attempted 338,724 authentic alignments and found zero compatible placements. It reused 154,165 matching bearing readings and performed 155,017 new bearing reads. The failure preserves each original wall and its foundation terms for a different applicable site or a source-preserving terrain solution. The stock Sunford City replay retains its verified partial grounded walk after the complete native reverse proof. It is still in progress and has no City acceptance credit.
