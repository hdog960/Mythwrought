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

## Verify installed access

Use Playwright and Chromium in a disposable local environment. Supply the current generated cache manifest SHA-256. The UI test serves only verified assets on ephemeral loopback, opens the exact pair via the isolated placement journal, and uses an initial test camera at the road. All measured travel uses stock player input. A worker or sale needs its own corresponding gameplay proof. This passive test cannot establish those functions.

```powershell
node scripts/ci/build-stage-cache-manifest.mjs --check
node tests/civ-prestige-initial-road-browser.mjs D:/scratch/pearfield-new/pair.json ac5f401774d4576e3db4077d01290510f0c834583229ef3b733a6efd87d907b6 assets/civilization/negative743-woodland/5980f67bd4a3facc6bf7df89261785bdef0e27c201bb6ef033411fa92a2a1d91.json.gz e28563807159333e677bb4f79b08ffdaf0b5086ba07eb8786f775b63cbc881db D:/scratch/pearfield-browser '[[7.5,1,6.5],[7.5,1,11.5],[7.5,1,14.5],[7.5,1,15.5]]'
node tests/helpers/civ-prestige-session-evidence.mjs D:/scratch/pearfield-browser > D:/scratch/pearfield-browser/launch.json
```

Use a new output and profile per site. The same site's fresh Chromium process reopens its own profile with the origin stopped. The optional post-run inspection reads only those two disposable Chromium session records. Keep the profiles private. The launcher is part of the evidence and changing it invalidates comparison with previously recorded launcher hashes.

## Review the two-site passive case

```powershell
node tools/civilization/prepare-passive-prestige-review.mjs D:/scratch/paired b08f810df6fdc4a872ef1d78837e57a00d23fd69bec52f0063cae2c58257c8c3 D:/scratch/review-new
```

The supplied digest applies to the accompanying Glowglass evidence. The directory contains the current seven-check prefab manifest, its content-addressed Builder evidence under `artifacts`, and two folders `site-1` and `site-2`. Each folder includes `request.json`, the native summary as `native.json`, `pair.json`, `report.json`, `launch.json`, and the front, inside and returned PNGs. The index `inputs.json` binds the producer, Builder tree, current approval baseline, manifest hash and both sets of JSON file hashes. The screenshots are pinned by each report.

The reviewer supports this specific decorative greenhouse layout and passive role only. It checks every recorded approach and road point, original features, actual grounded travel through each passage, normal Save, disconnected readback, distinct seeds and fresh sessions. It declines additional support or custom behavior for this path. The owner must review the role and images independently. A staged output under `pending-only` exists solely for stock catalog readback. **Never copy it to production.**

For owner intake, resolve each artifact digest to the matching bytes in the package. Open the prefab and both sites independently with `openProductionQualificationReceipt`, the owner's exact pins and scoped assertion checks. Use the unmodified `entry.unsigned.json`, independently verified expected scopes and the opened receipts with `writeQualifiedOriginalServiceProduction`. Start from the unchanged production packet. Append only the matching producer source and geometry record as shown in the draft assembler. No one-site exception is needed. Recheck dependencies and the staged cache before any publisher decision.
