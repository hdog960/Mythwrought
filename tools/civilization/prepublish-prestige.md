# Prestige pre-publication review

Run from the exact LF development checkout. Set BUILDER to the matching clean frozen Builder checkout.
Use a separately communicated SHA-256 for the index. Use a new output directory outside the checkout.

```
node tools/civilization/prepublish-prestige.mjs INDEX.json INDEX_SHA256 NEW_DIRECTORY
```

This command reopens existing sealed evidence. It does not create gameplay evidence, grant a policy, run a writer, or change the live deployment. It compares prior admission bytes and source, reruns the prefab preflight for pending inputs, recomputes the stock asset manifest, compares both placement and paving against the mounted panels and fixtures, and checks grounded travel, screenshots, Settings Save, the launcher timeline, and offline readback of all six banks. Three existing receipt, single-site and writer test files run concurrently. A failed check blocks the review summary.

## Input

Use a UTF-8 JSON object with schema `prestige-sealed-review-v1`. Set `directory` relative to the index and `approvals` to the prior production-approvals.json.gz SHA-256 **after decompression**. Both `entry` and `prefab` use `{"file":"…","sha256":"…"}` relative to that directory. Each of the one or two `sites` uses the same fields plus `seal` (tested nonblock-stage-assets.json digest) and `launch` (launcher audit artifact digest). Supply `artifacts/<sha256>` beneath that directory for the original, evidence, native report, launch records, pair, browser reports, photos, and all cited Builder digests. Use the exact unsigned receipt bytes. Do not select filenames as trust roots.

* A single site requires an independent Alpha policy. Optional `policy` is its artifact digest for cross-checking only. If absent, obtain owner review and reassemble with the reviewed reference before readback. The normal owner must still call openAlphaSingleSiteIntakePolicy and use the guarded writer.
* With two sites the scopes, plans, placement/paving stages and browser sessions must be distinct. A changed launcher still refuses. The CLI accepts only a current installed seal.
* This first path handles Village first-road residences and passive public buildings at turn zero, or at the one quarter turn that their contract and native run both prove. A turned run must also record its orientation, which is checked against the contract. Keep jobs, retained-road proofs, and house template/bed registration on their own paths. A residential fixture proposal never creates a housing role.
* An original with two authored doors has `ordinary` site receipts with no Prestige digest. Both doors, both lanes, the rooms between them and the whole road must be on the installed walk, and `artifacts` also holds the second door's view. It always needs two independent sites. The one-site policy requires a single entrance.
* Append `--existing` only to audit an already published row. Drift is reported, never reused as a fresh seal. This mode outputs no receiving or readback proposal. It cannot add an admission.

## Hand a passive building to the writer

For a passive public building in one Village or Town class, let the sealed index feed the stock writer. Nobody types catalog rows, receipts or build digests.

```js
const {buildIdentity,openPassiveCatalogHandoff}=await import('./tools/civilization/passive-catalog-handoff.mjs');
const handoff=await openPassiveCatalogHandoff({indexFile,indexPin,siteReviews,verifySite});
// Only the receiving owner, after independent review, invokes handoff.write(newFolderOutsideTheCheckout).
```

The state says what to do next. `format-only` lists each missing or misnamed field, such as `to.approvals` found as `approval`; correct it, and give the corrected bytes a new pin. `evidence-differs` carries the stock check's own reason and any site decisions; renaming fields cannot fix it. `not-eligible` means that the role or class has another route. Only `ready-for-owner-write` can write, and only a detached packet for the owner to review.

In an owner review, use `buildIdentity(fullCommit)` for the `commit`, `seal` and `approvals` of `from` and `to`. To check an index without writing, run `node tools/civilization/passive-catalog-handoff.mjs INDEX.json INDEX_SHA256`.

## Collect one house after its two runs

For an original house in one Village class at turn zero, run this from the game root once both installed runs have passed:

```
node tools/civilization/prepare-house-prestige-review.mjs BUILDER NATIVE_REPORT NATIVE_REPORT_SHA256 NEW_FOLDER "WHO LOOKED AT THE PICTURES AND WHAT THEY SHOW" PAIR_1 RUN_FOLDER_1 PAIR_2 RUN_FOLDER_2
```

It walks a resident to every bed and back in both staged saves, then files the finished evidence. `NEW_FOLDER/index.json` is the input for this review, and the command prints its SHA-256. `NEW_FOLDER/residential-receiving.mjs` is the current room registry plus the rooms of this house, for the owner to review before sealing. The sentence about the pictures has to come from a person who looked at them.

Use the checkout that made the runs. The launch record keeps the time at which the runner file was written, so a later checkout is refused. To build the packet elsewhere, first save the output of `node tests/helpers/civ-prestige-session-evidence.mjs RUN_FOLDER` there as `RUN_FOLDER/launch.json`.

When the owner calls the writer, `readResidentialArtifact` returns the bytes of `NEW_FOLDER/review/artifacts/<digest>`. The stock house check counts the residents from those bytes.

## Detached owner handback

Keep each site receipt, report, launcher, pair and manifest on its original digest. The index and
qualified writer must still name the independently reviewed current approval baseline. An old
index, changed launcher, stale prefab or invalid original proof still refuses at its stock gate.

For a changed seal the owner passes the same two additional arguments to both stock functions.
The CLI cannot load them from a candidate.

```js
const review = await prepare({indexFile, indexPin, siteReviews, verifySite});
// Inspect review.result.handback. Continue through normal independent owner review.
// Only the authorized owner supplies siteReviews and verifySite alongside the
// existing arguments to writeQualifiedOriginalServiceProduction.
```

Use a Map keyed by the complete original site receipt SHA-256. Each value supplies
`{bytes, expectedSha256, readArtifact}` with the owner pin from a separate trusted channel.
The synchronous reader returns raw bytes by digest. The pinned JSON has schema
`prestige-owner-site-review-v1`, the active `owner` object, receipt digests `site` and `prefab`,
and `from` and `to`. Each side pins `commit` (full Git ID), `seal` (raw manifest), `approvals`
(uncompressed), `report` (native generation from the original placement stage), `occupancy`
(draft capacity), and `observation` (independent readback). Each digest is lowercase SHA-256.

The owner must supply a trusted synchronous `verifySite({build,site,prefab,owner,report,capacity})`.
Recompute the observation from that exact build and installed source. Return the identities
`commit, seal, approvals, owner, site, prefab, baseline, report, capacity` and independent
digests of ordered competing `choices`, `mounted` inputs, `terrain`, predecessor and road
`ownership`, `swaps`, live `occupancy` and `jobs`. Copying the expected observation or
using draft capacity as live behavior is invalid. Without this verifier, hold the site.

Only one unrelated append with an intact ordered prefix and checked shell packaging is supported.
`PRESTIGE_SITE_HOLD` carries per-site `decisions`. Resolve a named missing input on its indicated
side first. Physical drift ties all five checks together. Isolated live occupancy or job drift
requires gameplay, normal Save and independent offline recovery. The existing writer still needs
a complete stock receipt. Never splice evidence. A decision grants no policy or publication rights.

The 1488 → 1490 replay is opt-in and excluded from `npm test`. Use a separate LF checkout
of the reviewed five-file deployment on `f48195d5` with 1488 history. Keep the original
unpacked native archive outside the repository. Set `MEADOWACRE` to its root and run

```
node --test tests/prestige-site-handback-1490.replay.mjs
```

Both revisions' pinned `report.json` and `occupancy.json` are required. Missing or altered
files fail the replay. Only the drift regression uses actual generation. Positive readbacks
are synthetic controls.

## Owner review

Review `review.json`, the bound originals, views and actions. For passive services the draft `service-receiving.mjs` carries exact independently recovered panels and variant assignments for the reader. The separate housing path uses `fixture.json` where required. Keep the prior-row digest in `readback.json` and its SHA-256 from the independently reproduced review. Only the publisher may stage the normal guarded decision and any reviewed receiving data. Run in that staged tree before publishing.

```
node tools/civilization/prepublish-prestige.mjs --readback ABSOLUTE_READBACK_JSON INDEPENDENT_SHA256
node --test tests/prepublish-prestige.dev.test.mjs
```

Readback requires one new decision, an unchanged prefix of the previous admissions, unchanged other fixture maps, the expected source and receipt references, matching class restrictions, and the stock reader's exact door and static-placement digests. Keep the existing owner gates and final remote readback. A review packet has zero catalog credit.

## Resumed passive installed evidence

The owner reviewer may pin the explicit `mythwrought.prestige-installed-continuation-evidence.v1` launch reference for one exact passive site with no operable doors. The reference points to the untouched earlier stock report, the later installed report, their exact placement and route, the copied profile custody, and separate offline navigation and cache evidence. A failed earlier visual record remains a failure; it supplies only the exact mounted geometry and route relationship. The later bounded stationary visual, real travel in both directions, ordinary Settings Save, and independent stopped-origin recovery must each pass. Do not merge reports into a synthetic stock report or recycle evidence across sites. The existing single-run path and substantive receipt checks are unchanged.

The reference supplies evidence only. It cannot open a one-site policy, authorize an unusual approach or terrain adjustment, or grant catalog or settlement approval. This release changes only developer-side prepublish tooling, not the browser launcher, runtime, or registry.

Independent frozen-1468 controls: Snowbud source `8d236275eadd1806e2bf26b5ec3f353c0e900ebde3e54871329a5e0f2155c1cd`, Glazestead v120 seed `2131249359[1,-2]`, pair `3825ed1b547abb385c250b4dde49596a27638a1253cfd4afa46e848ebaa4122d`, continuation archive `66883b210312e5a65b98b2e2f1a5a16575ead525a50433d86fdcf99130e72a30`. The unchanged stock boundary accepted both linked artifacts for this site. Rehashed mutations affecting prior refusal, profile independence, refused origin, cache membership, or target order were rejected. Additional boundary controls rejected a different role, raw navigation in place of the explicit reference, and the original failed report presented alone. Snowbud is not admitted by this tooling change.

## Early prefab freshness check

For a pending R1 Hearth original, run the existing prefab entry with the independently pinned
manifest and evidence directory before committing to a site. Set `BUILDER` to the clean frozen
checkout. Resolve manifest paths from the game root, or use absolute paths. The normal passive
and prepublication reviewers use this same check before installed site review.

```sh
node tools/civilization/prepare-prefab-review-packet.mjs MANIFEST.json --builder-evidence=ARTIFACT_DIRECTORY
```

Read the candidate's `status` and `freshness` from the JSON. A successful process exit alone
does not mean the candidate passed.

* `reuse` retains the exact unsigned receipt bytes. No qualifier or browser run is needed for this check.
* `rebuild-required` blocks site review. Inspect `firstDependency` and run the returned `argv`
  directly from the game root with an unused output path. This selects one exact original with
  the stock native qualifier. Reassemble the prefab evidence from the new physical report and
  its dependencies and harness, then repeat the prefab check. Never patch the hashes in place.
* `refused` blocks dispatch. Follow `nextAction` to restore the original, clean Builder, runtime,
  dependency or pinned evidence. A missing or changed physical report cannot trigger a rebuild.

This path checks single-original selected Hearth reports, at the one turn their contract allows, for current R1 residences,
passive services and other R1 entries citing the archived physical report. Existing controls
and recorded historical mode keep their existing semantics. No site credit, policy, owner
signature or publication is granted. Installed build compatibility and independent sites
retain their separate requirements.

## Direct captured Prestige handback

The receiving owner supplies `occupiedReviews` and `firstRoadReviews` maps keyed by the exact unsigned site receipt digest, never by a candidate-selected flag. Each review pins the original runner, its exact stock base, test-only patches, and its complete runtime import closure. Occupied evidence is checked against the unchanged earlier owners, connector and original before/after stage bytes. First-road evidence uses the existing stock assertions and the reconstructed custody verifier. The original report, pair, launch and source are never re-signed. A different site, reused browser session, changed stage, capture or source refuses.

For an older captured site, `prestige-owner-captured-site-review-v1` is an owner-pinned handback for a direct Prestige installation. The stock immutable snapshot, append-only catalog/asset/shell checks and current publisher lease still apply. The newly appended source must be outside the captured biome/class pool; all other sealed changes refuse. The independently supplied `verifySite` must bind the actual reviewed archived capture and exact receipt/owner/target. An omitted or different verifier refuses. This is not a substitute for a qualified original, actual playable proof or the final guarded writer. This lane is scoped to one unrelated append; a changed relevant pool or shared runtime remains held.
