# Screeledge Switchback Stone Baths at pristine v120 Craggrove: Prestige plan, native mount and installed run

**Scope: one Prestige site, developer-only.** The detached Prestige receiver produced the plan and stage pair. The pair was installed with the existing scoped receiving path under isolated test authority. There is no owner signature, receipt, grant, catalog write or phone test. This evidence alone does not change the production catalog (213).

- Original: `r1:bathhouse:mountain:small:001`, source `72b718a23a1af251611d8a5e80ca8efcb51be3059e800c04b4656e67bce28954`, through the repo's seed180-mountain reviewed packet (Builder `adcdef73`).
- Site: `civ:surface-v1:167826651:9:8` "Craggrove", `mythwrought-world-ascension-v120`, mountain village.
- Before-image: the untouched stock world. It has no edits, no Pack 2 and an empty Pack 3 owner. The Prestige before is the `before` of the 2026-12-14 native pair (`485cded6…`) as the receiver reads it, with the empty Pack 3 owner included. Its SHA-256 is `0eae6fcb25518b9d49e6a17e7f64495e1c4462dd5be2704e33de66a906a87059`.

## Why pristine, and why no reviewed road socket
`stock-ordinary-entry-refusal.json`: stock ordinary generation at Craggrove with the 213-row production catalog refuses with `incomplete-settlement` (3 of 8 plots). The stock world therefore has no Craggrove village and no road.

The detached preflight compares parcels against an existing reviewed road socket. It records `missing-reviewed-road-socket` for this parcel, and that is its only conflict. The native mount does not use the preflight, and no preflight rule was changed.

## Gates found and how each was handled
1. **Reviewed 2026-12-14 pose `[7356,18,6474]`:** the receiver refuses with `blocked-entry` (step-height). The first natural stance at `[7365,17,6473]` is 2 below the doorway. The native pair bridged this with fill outside the footprint, which Prestige refuses without a paved-route permit. The bounded doorway retry exceeds `hillside-cut-budget`. This pose was not used.
2. **Stock-scanner parcels:** the scanner ran with terrain adaptation off, accepting no approach fill and approaches of at least 3 cells. It covered 36 centers and 2,605 attempts and found 15 poses (`stock-scanner-poses.json.gz`). All 15 first failed with `Hillside deferred paving differs from the exact plan`. The pavers matched exactly; only the stage chain differed. The road stage dropped the empty Pack 3 owner that the placement stage had read, because the joint patch passes `retainPack3Owner` and `prepareRoadPlacement` ignored it.
3. **Adapter:** `tools/civilization/prestige-dev/deferred-road-pack3-owner.patch.gz` makes `retainPack3Owner` work for its single caller. The Pack 3 overlay-generation guard still applies whenever Pack 3 content is mounted. After the patch, all 15 poses mount with 0 cuts.

## Plan used: least footing
Pose `[7361,17,6494]`, turn 0. Plan SHA-256 `a2982fd70f1e6a6796fbb60882040f25d2d95da171948b8940f7c40793e8bc09` (`prestige-plan.json`).
- 0 cuts, 103 footing cells in 101 columns under the footprint, and no approach fill. No Earthworks permit was used and no biome generator changed.
- Stock road: `[7370,16,6489]` to `[7370,17,6485]` with 3 pavers.
- Placement stage `e328031d…`, paving stage `9556b5c3…`; the two stages are consecutive.
- An independent clone replay produced identical plan, placement and paving bytes.
- Every staged world edit lies in the footprint, a planned footing column or a planned paver.

## Installed run on the canonical runtime
Release `20261217-alpha-saffroncup-general-1376`, offline from the service worker, in a disposable Chromium profile.

| Gate | Bootstrap | New-process offline reopen |
|---|---|---|
| Paver → door → bathing court walk, stock controls, every stop within 0.3 and grounded | 25/25 in, 24/24 out | 25/25 in, 24/24 out |
| Authored `bath-attendant` attends the bathing court | yes | yes, `restored: true` |
| Stock "Use the bathing court" | "You use the staffed bathing court at Screeledge Switchback Stone Baths." | same |
| Normal Settings Save | "World edits verified and saved" | – |
| Live village save equals the Prestige staged image (`3472b273…`) | before and after Save | yes |
| Pavers / landmark | 3/3 | 3/3; landmark kept |

No page errors occurred.

## Commands
```sh
REPO=<detached receiver + joint + grove + this patch> CANON=<checkout> node harness/scan.mjs SCAN.json
REPO=… CANON=… node harness/place.mjs SCAN.json 7361,17,6494 OUT_DIR
REPO=<checkout> PAIR=OUT_DIR/stage-pair.json PLAN=OUT_DIR/plan.json node harness/prepare-browser.mjs INPUT.json
ORIGIN=… PROFILE=<new> REPORT=boot.json REPO=<checkout> node harness/prestige-browser.mjs INPUT.json
ORIGIN=… PROFILE=<same> REPORT=reopen.json REPO=<checkout> node harness/prestige-browser.mjs INPUT.json --reopen
```

## Remaining for an admission
- An owner-pinned prefab receipt, which is the first gate.
- Owner-pinned typed Prestige site receipts carrying this plan digest and before-image digest.
- A second, distinct generated mountain village site. Another pose, plan, receipt or before-image at Craggrove does not count as a second site.
