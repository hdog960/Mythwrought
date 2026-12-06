# Resume Mythwrought Alpha 1.0 in regular ChatGPT

The canonical development branch is `dev/business/mythwrought-alpha-civilization-20261203` in `hdog960/Mythwrought`. Start from the latest GitHub checkpoint and its `next` field. The checkpoint records which outcomes are verified, what is still pending, and how to reproduce the next step. [Draft PR #564](https://github.com/hdog960/Mythwrought/pull/564) · [Latest checkpoint](world-ascension.json) · [Writer record](active-development.json)

## Copy into a new chat

> Develop Mythwrought Alpha 1.0 from `hdog960/Mythwrought`, branch `dev/business/mythwrought-alpha-civilization-20261203`. Read `docs/developer-checkpoints/ALPHA_MANUAL_HANDOFF.md`, `docs/developer-checkpoints/world-ascension.json` and the affected section of `docs/civilization/CONTINUATION.md` at the current GitHub head. Continue one concrete task from the checkpoint's `next` field. Use the existing game owners, pinned Builder sources, and narrow verification. If you cannot write the repository, deliver an applicable unified diff against the exact base SHA, a focused test command, and a short result or reproduction note for the human or Codex to pick up. Report which checks actually ran. Follow the repository's continuity procedure for canonical writes and keep production release approval in place.

## Work with the access available

- With a terminal, run `node tools/devkit/continuity.mjs status` in the canonical checkout and verify the remote HEAD and active writer. Use Node 24 and the existing GitHub login. If you need the pinned Builder source, fetch commit `adcdef7351e4c18a0129c50624cad4f7889e828b` and open it in a detached worktree. Keep the frozen source clean. [Continuity commands](../CROSS_CODEX_CONTINUITY.md)
- With GitHub read access, open the checkpoint, writer record, and requested source files at the exact same revision. Use the copy-ready prompt and return a patch, its base SHA, the test command, and any evidence. If the chat cannot open GitHub, paste the checkpoint and relevant source files or attach a branch ZIP for that exact revision. The manual developer can build a patch while the canonical branch remains available for continuity.
- The continuity tool recognizes `personal` and `business`. A browser chat with no authorized Git and terminal access can hand back a patch for a recorded writer to publish. For a new terminal session that will publish, use the recorded release or creator-authorized recovery after the current writer stops. This is also how a later Codex session safely incorporates the manual patch. [Transfer and recovery](../CROSS_CODEX_CONTINUITY.md#transfer-ownership)

## What to carry forward

- Candidate v335 `20261204-saffroncup-guard-rc1` passed stock keyboard and touch traversal of the original Saffroncup doorway and street, and exact Save and reopen of 21 original buildings, 2,440 cobbles, and both receipts. The automatic terrain survey reproduced the same complete city bundle at SHA-256 `13a9f5a99d728d2028defc81d23bd5da7ec9a79cfc6dbc7a5db9e6026d5cd8dc`. The original city passed 20 native routes in both directions. Reuse this scope for changes outside the game, stage, controls and persistence. [Native survey](evidence/2026-12-04/v335-seed42-adaptive-city-native.json) · [Stock touch](evidence/2026-12-04/v335-seed42-city-touch-browser.json)
- The original seed 42 city has a machine-readable file with all 21 proposed placement contracts and the exact evidence each contract uses. A developer can inspect or use the file to prepare the next approval or ordinary generation change without rebuilding the 21 structures. The approval receipt is still pending. [City technical candidate sheet](evidence/2026-12-04/v335-seed42-city-technical-candidates.json)
- The original bounded catalog now has a separate terrain-led rehearsal of 20 fresh plots, with 19 two-way native routes and 2,189 cobbles. It used the 21 reviewed contracts and an isolated test receipt. v335 also crossed the original Saffroncup doorway with the stock touch controls and preserved the new city and both receipts through stock Save and cold reopen. [Native original-catalog city](evidence/2026-12-04/v335-original-catalog-adaptive-city-native.json) · [Stock touch and cold reopen](evidence/2026-12-04/v335-original-catalog-adaptive-city-touch.json)
- Development candidate v336 removes a duplicate terrain restore during regular verified Save. The exact 143,311-edit city saved in 12.1 seconds in the local native check. Chromium confirmed stock touch, Save and cold reopen, and Linux WebKit upgraded the previous installation and reopened its exact historical save offline. [Native save timing](evidence/2026-12-04/v336-original-catalog-city-save-timing.json) · [Chromium stock touch](evidence/2026-12-05/v336-original-catalog-adaptive-city-touch.json) · [Installed WebKit](evidence/2026-12-05/v336-installed-upgrade-webkit.json)
- The adaptive city's exclusive writer refused withdrawn eligibility and reproduced the full native bundle once eligibility returned. Candidate v337 also reuses already-verified identical journal payloads. Its native Save took 7.0 seconds. Chromium took 12.3 seconds through the stock save menu and cold-reopened the generated city with both exact receipts. [Exclusive writer](evidence/2026-12-05/v336-original-catalog-adaptive-city-lease.json) · [v337 native timing](evidence/2026-12-05/v337-original-catalog-city-save-timing.json) · [v337 stock recovery](evidence/2026-12-05/v337-original-catalog-generated-save.json)
- The larger seed -88 `[-3,-1]` city staged 23 original buildings, 2,118 cobbles and 32 authored beds. Native replays verified all 22 street connections and all 32 home routes in both directions. Stock Chromium passed the original tavern doorway, a street step and Save and cold reopen with both typed receipts. Use the compressed exact stage and route report for the next citizen lifecycle task. [Native report](evidence/2026-12-05/v337-negative88-32-bed-city-native.json) · [Exact compressed stage](evidence/2026-12-05/v337-negative88-32-bed-city.stage.json.gz) · [All 32 home paths](evidence/2026-12-05/v337-negative88-32-bed-city-home-routes.json.gz) · [Stock Save and cold reopen](evidence/2026-12-05/v337-negative88-32-bed-city-browser.json)
- Candidate v338 connects the first resident to the exact west bedroom of `r1:house:desert:medium:011` through the existing game registration and creature owners. The native MobEngine completed the full 35-waypoint route. Stock Save during grounded movement cold-reopened the same citizen identity and revisions with exact workday bytes and city save. Use this witness when adding other home and workplace assignments. [Resident source](../../src/civilization/desert-city-resident.mjs) · [Stock Save and cold recovery](evidence/2026-12-05/v338-desert-city-resident-browser-save.json)
- All 32 verified homes now have a deterministic logical citizen assignment with the original building version, room, bed, grounded home position and exact route digest. Every home route passed in both directions with the resident's physical body and existing MobEngine. The plan preserves the first resident's identity and records the existing eight-active-actor budget for future projection. [Exact logical resident plan](evidence/2026-12-05/v338-negative88-resident-plan.json) · [32 original creature routes](evidence/2026-12-05/v338-negative88-all-resident-mob-routes.json)
- Candidate v339 verified two nearby residents moving at once and cold-reopening their independent stock workdays. Two actors were awake under the existing eight-active budget. Both registrations, exact workday bytes and the complete city save recovered. Use this focused witness when expanding the same owner to the full logical household plan. [Two resident registrations](../../src/civilization/desert-city-resident.mjs) · [Two exact stock workdays](evidence/2026-12-05/v339-desert-city-neighbors-browser.json)
- Candidate v341 verified all 32 household receipts and the existing Cinnabar market worker in the stock game. Both nearby workday bytes and the exact city save recovered. The distant Dunewillow resident activated when visited and the prior pair went dormant, within the engine's eight-active budget. [Stock population verification](evidence/2026-12-05/v341-desert-city-population-browser.json)
- The first native commute joins Saltlinden's original west bedroom to Saffroncup's counter. The creature engine walked all 197 waypoints in both directions and arrived grounded. Use the exact route archive for the next workplace assignment. [Street and doorway approaches](evidence/2026-12-05/v341-negative88-street-approaches.json.gz) · [Complete 197-waypoint commute](evidence/2026-12-05/v341-negative88-saffroncup-commute.json)
- Candidate v342 gives the same Saltlinden citizen the publican role under an exact original road receipt and a dedicated workday generation. The focused browser command accepts `--desert-city-commute` in place of `--desert-city-population` to exercise stock Save and recovery of the work route. The latest checkpoint records its result. [Employment source](../../src/civilization/desert-city-resident.mjs) · [Generated native commute](../../src/civilization/saffroncup-city-commute.mjs)
- The signed city's review now includes visual evidence for all 23 original versions. The original catalog verified all 23 exact placements and 22 bidirectional links in its read-only rehearsal and requires a production approval receipt. The technical candidate sheet pins the exact source versions and receipts for review. [Complete source intake](evidence/2026-12-05/v338-negative88-32-bed-city-intake-complete.json) · [Technical candidate sheet](evidence/2026-12-05/v338-negative88-32-bed-city-technical-candidates.json) · [Catalog rehearsal](evidence/2026-12-05/v338-negative88-32-bed-city-catalog-path.json)
- The generated footprint has its own 20-contract review sheet with exact placements and source evidence. Use this sheet for the generated city and the earlier 21-contract sheet to reproduce the wider technically reviewed source cohort. [Generated footprint candidate sheet](evidence/2026-12-05/v337-original-catalog-city-technical-candidates.json) · [Generated footprint evidence](evidence/2026-12-05/v337-original-catalog-city-admission.json)
- The complete bounded Builder export verified 3,030 original versions. The 2.90 GB geometry directory is generated locally. The compressed manifest and browser proof are on GitHub, so use the 21-source city cohort for the next settlement task and reuse the broad catalog qualification unless that source path changes. [Full Builder export](evidence/2026-12-05/v336-full-bounded-builder.json) · [Exact compressed manifest](evidence/2026-12-05/v336-full-bounded-builder-manifest.json.gz)
- Production Home Screen remains `20261129-veilreach-corrective-v2` at main `9f4d86074f65a98d7bbbbf447a20805d2ddf5a6f`. Keep the original production catalog admissions, ordinary world activation, Alpha gates, actual iPhone qualification, and approved release as distinct milestones. The official CIV phase ledger currently records 4% weighted completion, 1 of 18 phases and 0 of 16 acceptance gates. The unified roadmap supplies no overall cross-program percentage. [Roadmap and evidence](../civilization/CONTINUATION.md)
- The Foundry is optional and runs outside the game. Stable v1.0.0 at `dabb244a580ad1bd19aa724534d73756734b8663` helped catch an omitted offline dependency, verify archived captures and run narrow static checks. Reuse relevant evidence and run a focused native or browser check for the actual change. [The Foundry](https://github.com/hdog960/The-Foundry/tree/dabb244a580ad1bd19aa724534d73756734b8663) · [Developer efficiency](../DEVELOPER_EFFICIENCY.md)

Working directories and large generated geometry packages are disposable build outputs. Reproduce the slice relevant to the checkpoint. To continue an interrupted bounded export in place, rerun its original command with the same output directory and `--resume` after that export has stopped. It reuses files that match their original versions and rebuilds an interrupted file. A fresh workspace can regenerate that package from the pinned Builder source. [Architecture and evidence](ARCHITECTURE_AND_EVIDENCE.md)

## Resume from the exact 32-bed city save

The published compressed bundle skips the complete terrain search when the next task needs the same source city. Run from the canonical checkout with `BUILDER` pointing to the pinned Builder worktree.

```sh
trial=$(mktemp -d)
evidence=docs/developer-checkpoints/evidence/2026-12-05
gzip -dc "$evidence/v337-negative88-32-bed-city.stage.json.gz" > "$trial/city.stage.json"
node tools/civilization/audit-city-housing.mjs "$BUILDER" \
  "$trial/city.stage.json" "$evidence/v337-negative88-32-bed-city-native.json" --routes > "$trial/city.housing.json"
```

Use the same unpacked save for the focused population browser witness. Set `CHROMIUM_EXECUTABLE_PATH` to an installed Chromium executable when the browser is supplied by the system.

```sh
node tests/civ-closed-game-browser.mjs \
  --surveyed-village="$trial/city.stage.json" \
  --surveyed-evidence="$evidence/v337-negative88-32-bed-city-native.json" \
  --placement-identities --desert-city-population
```

## Reproduce the 32-bed city trial from pristine terrain

Run from the canonical checkout with `BUILDER` pointing to the pinned Builder worktree. The first command uses the published positions and validates each original source version before proceeding. The second command verifies the authored beds and resident standing positions from a cold reopen of the exact save.

```sh
trial=$(mktemp -d)
joint=docs/developer-checkpoints/evidence/2026-12-05/v337-negative88-all-compatible-homes.json
node tools/civilization/audit-natural-city.mjs "$BUILDER" -88,-3,-1 \
  --district-width=704 --expanded --housing-target=32 \
  --resume-poses="$joint" --stage="$trial/city.stage.json" > "$trial/city.native.json"
node tools/civilization/audit-city-housing.mjs "$BUILDER" \
  "$trial/city.stage.json" "$trial/city.native.json" --routes > "$trial/city.housing.json"
```

Run the cold housing check after the city command produces the stage. If the stage command refuses the candidate, read its exact state and reason in `city.native.json` and update the checkpoint with that result.
