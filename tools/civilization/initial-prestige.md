# First road for one original

Use this developer workflow for a **new, pristine v120 Village**. It produces a detached building and paving pair for review. A single building earns no settlement credit. Neither a historical source pack nor an isolated browser gives a site permission, a worker, or a production admission.

## Prepare a first road

From the repository root, run this example with an unused output directory.

```powershell
node tools/civilization/prepare-initial-prestige.mjs tests/helpers/pearfield-initial-prestige.json 3614332607003c9738f154ee2af6c2e4a02fcd8795228c896b918dfb9083f2e9 D:/scratch/pearfield-new
```

The example includes the original six empty owner banks and the authentic Pearfield descriptor. For another case, obtain `before` from `readVillagePlacementSave(storage, seed, {includePack3:true})` on a newly created primary game world. Obtain `site` through `discoverProceduralSettlementSite` before construction. Hash the exact JSON serialization of each, then hash the entire request file. Use the exact source and contract from the repository's bounded Builder pack. Keep the hashes coupled to the actual source and site. An input digest detects drift and carries no authority.

The command reopens the original primary banks in memory, checks ordinary production biome and class support, exact Alpha identity, and rederives the site and source. It refuses occupied saves. It checks flat or stepped approaches for a single turn-zero north entrance and a straight outlet. When the straight one fails, five to seven dry natural cells may turn instead. Radius, distinct column and full check limits are explicit. The score target permits early termination once an unraised entry has been seen. A refusal within those limits does not prove an entire region unusable.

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

Inspect `metrics.brush` in `summary.json` for protected parcels, attempts and elapsed milliseconds. An unsigned `hillPreview` requires dry contacts, additive terrain, clearance, a stock preflight on the projected grade, new paving on original ground or along the pad's own new edge, and two-way travel along the projected doorway and road. The original construction image and the natural outlet stay intact. The planner preserves water and its one-block buffer. It refuses secondary cuts and extra treads. The physical check projects the entry floors only. A mounted doorway and installed gameplay still require a separate proof.

When a pad has no straight lane, or stands more than three blocks above it, the planner looks for level untouched ground beside the pad. It follows the pad's one-cell edge for at most eleven cells from the door. Up to five of them are the unpaved approach, and the road then paves original ground. A longer edge goes to the stock `planPrestigeHillRoute`, which paves that edge and ends on the first natural cell. Every natural cell still passes the owner and water checks. `hillPreview.detour` records the kind, the outlet and the natural cells checked beyond it. In `metrics.brush`, `detours` counts these pads, `noWayOut` the ones without level ground, `repeated` the refusals not tried twice, and `cliffs` the pads left until last because the ground beside them drops more than ten blocks. The limits above are unchanged.

`hill-proposal-needs-independent-review` keeps `ok: false`, exits with code 1 and emits no `pair.json`. The hash in the successful brush attempt binds the compact JSON serialization of `hillPreview`. Keep the request and summary together for independent review. A proposal carries no installation rights.

### A passive original in an ordinary Town

A large original has no Village weight, so its first class is a Town. `prepare-desert-town-passive.mjs` prepares one there when the building needs no worker. The Village command keeps its Village rule, and Briarhall keeps its own Forest receiver.

```powershell
node tools/civilization/qualify-original-building-families.mjs $builder $report --selected-hearth-services --pending --sources=r1:greenhouse:desert:large:001
node tools/civilization/prepare-desert-town-passive.mjs $request $requestSha $newTrialDirectory $builder $report $reportSha
```

The request has the Village fields without `producer`: `seed`, `before`, `beforeSha256`, `site`, `siteSha256`, `source`, `bounds`, and optional `heldLots` as `[minX, minZ, maxX, maxZ]` rows that must stay free. Add `--describe-site` to check the site against the stock survey without reading any lot. A changed site is refused, and `summary.json` lists what stock offers now.

`desertTownPassiveOriginals` is a closed list. Each row names one exact source and contract, and the functions that the source itself declares switched off. The receiver also refuses a source with working fixtures, or a native report that found a workday. A row is not an approval. The result is a detached pair, and the building still needs two independent Towns, installed checks and owner review.

A row may name another biome. Ordinary production does not build Temperate Towns by itself yet, so that row relies on the stock survey of the Town alone. Its site is still the one that stock discovery offers.

For the installed run, use the Town form of the stock runner. It takes the same arguments, and `-` as the output is the read-only preflight. It also saves `launch.json`. The interior stops must stand in every authored room.

```powershell
node tools/civilization/town-first-road-runner.mjs $pair $pairSha $originalJsonOrGz $seal $newOutput $stops
node tools/civilization/prepare-town-passive-review.mjs $builder $report $reportSha $newPacket "WHO LOOKED AT THE PICTURES AND WHAT THEY SHOW" $pair1 $run1 $pair2 $run2
node tools/civilization/passive-catalog-handoff.mjs $newPacket/index.json $indexSha
```

The second command files two finished runs for the third, which only checks them. On a newer build, run the qualifier and the second command again there. The browser runs stay as they are, and the owner supplies the captured site reviews.

## Derive a pending Village contract from the frozen original

A reviewed City archive can supply exact source bytes while carrying no Village grant. For a pending turn-zero R1 greenhouse whose frozen source, unmodified placement contract and current selected-service intrinsic report all agree, use the opt-in path below. The ordinary production reader must support the biome and class, the size must have positive Village weight and the exact Alpha source must still be pending.

```powershell
node tools/civilization/prepare-initial-prestige.mjs $request $requestSha $newDirectory --pending-intrinsic $builder $report $reportSha
```

Use a clean pinned Builder checkout and a current report from `qualify-original-building-families.mjs` with `--selected-hearth-services --pending`. The tool rederives the placement from the original foundations and validates the intrinsic dependency closure. It gives only the detached planner a single candidate. The historical settlement, stage, staff, and permissions are excluded. Omitting this option leaves the existing bounded-catalog path in place.

### Two authored outside doors

A worker-free greenhouse whose source names two outside doors uses the same command. The contract comes from the native constructor and keeps both doors, each on its own side. A doorway may stand behind its own grounded porch. `prepare-initial-prestige.mjs` then leaves the one-door receiver and the hill preview alone and uses the ordinary plot owner, which already gives every door its own lane. It scores the whole window by earthwork, plans the most level lot again from its exact ground, and requires a street at the first door, one stock road from there to the second, and the stock player walk through both doors and the rooms between them on the reopened village. `pair.json` carries a typed `mythwrought.two-door-village.v1` plan. A lot whose second door has no dry, unreserved way round is refused.

Launch it with an empty interior list and the pinned native report:

```powershell
node tests/civ-prestige-initial-road-browser.mjs $pair $pairSha $originalJsonOrGz $seal $newOutput '[]' --pending-two-doors $builder $report $reportSha
```

Use `-` as the output for the read-only preflight. The installed run walks the whole circuit in both directions and also saves `second.png`, the view of the second door. `twoDoorSiteReceipt` in `two-door-plan.mjs` writes the unsigned site receipt from that pair and report.

The initial CLI supervises one detached lot attempt for at most 90 seconds, including startup, discovery, turns, grading and stock staging. On timeout it exits 124 with `site-timed-out` and the last observed phase; there is no final pair or summary to reuse. A completed attempt includes `supervisor-timing.json` next to its unchanged stock summary. Callers may request a shorter deadline with `--deadline-ms=N` before the other arguments. Do not put a hard process timeout around the supervisor itself. The site bank advances to its next distinct request; the installed test and owner writer have separate lifecycles.

## Preflight passive receipts before native

For the passive trial launcher, the exact source, declared room and required browser/interior stops, and supplied stock shell seal are checked before any detached world process. An unsupported receipt profile is not a placement failure. To explore geometry without claiming a ready handoff use the detached native CLI independently.

For a normal passive workflow with both separately captured bound Village requests, compile one receipt intent:

```powershell
node tools/civilization/compile-passive-admission-ticket.mjs $builder $nativeReport $nativeReportSha $request1 $request1Sha $request2 $request2Sha '[]' $newTicket
node tools/civilization/prepare-initial-prestige.mjs $request1 $request1Sha $newOutput --pending-intrinsic $builder $nativeReport $nativeReportSha --admission-ticket $newTicket $ticketSha 0
```

Use slot 1 for the independent second site. A ticket freezes passive intent, the source/contract, release, and exact planned site requests; it is not approval and contains no predicted fit, placement, road, or installed result. The live and final reviewer still require real native, physical route, normal Save, and offline proof. A deep paired entrance declares its supplemental stock-native interior proof separately from browser exterior access.

### Normal ticket-bound passive launch

For an eligible frozen Village greenhouse, use one already compiled ticket and a separately pinned trial plan. Launch each exact slot with the same ticket, plan, source geometry, and shell seal:

```powershell
node tools/civilization/run-passive-prestige-trial.mjs --bound $request $requestSha $trial $originalGz $sourceSha $seal $stopsJson --pending-intrinsic $builder $nativeReport $nativeReportSha --admission-ticket $ticket $ticketSha $slot --auto-handoff $plan $planSha
```

The plan uses schema `mythwrought.passive-ticket-trial-plan.v1` and fields `ticketSha256`, `trials` (two distinct directories in ticket-slot order), `builder`, `intrinsic`, `intrinsicSha256`, `prefabDirectory`, `evidenceDirectory`, and `draftDirectory`. Use fresh output directories; reserve the same plan and ticket for both prompts. An already authenticated prefab packet can instead supply its `prefabManifestSha256`. Normally the tool builds the unsigned original visual packet from slot 0's actual report and pixels after it finishes.

After a stock native success, the CLI deposits the untouched pair before starting the browser. Real installed walking, Save, and cold reopen produce a separate observed browser record. A deep paired source additionally runs the stock grounded interior check against that exact saved pair; this is not browser movement. Missing or refused proof leaves the slot incomplete. Only once both slots are complete does stock unsigned qualification assess the pair. The stock draft's `admission-handoff.json` is a ready-for-review assessment only; the single immutable signal is `<draftDirectory>.admission-state/ready.json`, which pins that assessment. Nothing calls the catalog writer. Split builds remain held for separate compatibility review. The legacy discovery launcher remains available for exploratory or unsupported source profiles and does not emit ticket readiness.

### Resume evidence assembly without replaying gameplay

A resolved stock refusal is stored and its active lock is released. Inspect the named phase and retained attempt output, then choose a fresh attempt name without rerunning the browser. An interrupted process does **not** expire by time. The operator can recover only an exact reported lock token and only when the OS confirms that the assessor and every recorded stock child no longer exist.

```powershell
node tools/civilization/finish-bound-passive-trials.mjs --recover-lock $plan $planSha $ticket $ticketSha $reportedLockToken
node tools/civilization/finish-bound-passive-trials.mjs --retry $plan $planSha $ticket $ticketSha retry1
```

`--recover-lock` is for crashes only, not ordinary refusals. Each retry uses fresh output directories with the attempt suffix. The ticket, plan, installed evidence, and any prior ready signal stay unchanged.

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


## Before spending a browser pass on a residence

Use the same verified native house result and raw blueprint as the residential packer.
Pin the placement and reviewed overrides separately. The following functions are developer
checks. They never open an approval, write to player storage or grant access.

```js
import { prepareResidentialReceiving, compareResidentialPair }
  from './tools/civilization/residential-receiving-input.mjs';

const draft = await prepareResidentialReceiving({ blueprint, result, fixtureSha256, contractSha256 });
const comparison = compareResidentialPair(draft, pair, { scope, plot, beforeSha256 });
```

Require an independently opened exact original, a current native result, and SHA-256
of the compact JSON of each reviewed input. Get scope, plot and before-image from the
independent native request and plan review. Keep the raw stage pair unchanged. This
check handles one turn-zero house with a fresh Pack 5 bank and variant-only assignments.
The producer indexes the static placements after the door transformation. Never choose
a missing material or reuse a different source's room. A conflict requires review.

If the returned state is `needs-owner-review`, include the proposed module bytes, current
and proposed module digests, assignments, room route and stage comparison before sealing.
The existing receiver stays unchanged. An unchanged exact binding returns `already-bound`.
Compare all source and receiver dependencies against the intended browser seal and the
owner's approval baseline. Missing assignments, a different activation table or a changed
runtime require a decision before testing.

For every family hand off the pinned source, its selection and producer, current native
measurements and dependency list, the relevant receiving delta (or proof none is needed),
the resolved function and its existing worker contract if applicable, and the real site's
before-image, plan, approaches and stage pins. Include the launcher hash and expected
asset manifest before play. Add the original session, report and raw photos after play.
A second site needs its own evidence. A dual-entry building requires both approaches,
and a job requires its own actual stock action. Use the appropriate family verifier.

### One authored elevated theater entrance

Use `--prepare-pending` for an exact frozen R2 theater with a single north-edge
Y2 door and no archived fixture. Use its `initialRequest` source fields with an
independently pinned ordinary Village request and `--pending-theater`. The stock
contract and mounted navigation check the original entrance, foundations,
both walking directions, and each route target; an omitted target height
requires a unique authored floor. The retained Hearth route still refuses.
This derives a detached candidate, not install authority or catalog credit.

For a fresh single-door theater, pass the complete generated `initialRequest.source`,
including its ordered `turnContracts`. The planner rederives each contract from the
same frozen source. It excludes unresolved materials in `refusedTurns`. The stock
plot survey ranks by center displacement, then Z, X and turn. It rechecks the
rotated entrance, five-step approach and road, then stages the exact contract
with its original support and mesh budgets. A failed draft can advance within
the same limits while the before-image remains unchanged. Use the resulting
`selectedContract` and pose with `ordinarySha256` in summary.json for review.
Legacy requests retain their fixed turn. Archived fixtures retain their reviewed
orientation. This path issues no install or site rights.

### Lot-search deadlines

The archived qualification screen and initial frontage planner use a cooperative
90-second monotonic deadline per lot. A retained lot attempt keeps its clock
across one street socket's projection variants and native preflight; an initial
lot keeps its clock across one horizontal origin's grades, legal turns and brush
fallback. Expired options are not accepted, and search advances within the
already bounded shortlist. Search reports distinguish lot timeout, overall
search timeout (five minutes), and no fit. A synchronous native operation is not
preempted; its result is discarded when control returns after the deadline.
Detached drafts do not change the predecessor. No timer is applied to install,
normal gameplay, Save, offline recovery, or publication. A required independent
site still needs its own authenticated input; timing out does not authorize
another site or count as an independent placement.

### Exact native upper-section measurement

For a known final-render refusal, a byte-pinned --pending-intrinsic request may set
bounds.exactOrigin and bounds.reviewedUpperSection (a single key such as
sky:-217,-121,0, or all-authored for a complete scoped staging group).
This developer path accepts turn-zero frozen originals only, not discovery or a
widened site search. Use the same pristine before image and a current intrinsic
report. Source, contract, exact derived plan and before bytes must match. The
section must contain original source cells, and terrain and roads still pass the
usual receiver. The report includes nativeUpperMeasurement only from the stock composed geometry; a group reports every affected section,
both full and above-default bytes. A stage requires every native phase to fit 2 MiB
and the combined group to fit unchanged surface-construction resident ceilings;
all affected sections are recomposed from the persisted after-paving owners. It cannot be used as a runtime grant, site approval, or a
substitute for installed visuals, Settings Save and stopped-origin recovery.
