# Cross-Codex development continuity

The authoritative development branch is `dev/business/mythwrought-alpha-civilization-20261203` in `hdog960/Mythwrought`. Draft PR #564 is its scope and continuation record. Personal Codex and Business Codex operate one development assignment. Published evidence branches remain available as pinned sources. [Development draft](https://github.com/hdog960/Mythwrought/pull/564) · [Creator directive](CROSS_CODEX_DIRECTIVE.md) · [Ownership rule](https://github.com/hdog960/Mythwrought/issues/509)

The December 10, 2026 creator directive assigns active Alpha 1.0 development exclusively to Business Codex. The Personal transfer instructions apply when the creator explicitly reassigns development. Claude's release ended its development authority. Only the creator may reinstate it. [Ownership and quality audit](developer-checkpoints/2026-12-10-claude-quality-audit.md)

On December 11, the creator designated Personal Codex to finish Alpha 1.0 and directed the Business session to stop at its next verified checkpoint. This historical transfer used the live owner record. Use the current Business instructions for the next account transition. [Historical transfer and current handoff](developer-checkpoints/ALPHA_MANUAL_HANDOFF.md#historical-business-to-personal-transfer)

## Start a fresh workspace

```sh
git clone -c core.autocrlf=false --branch dev/business/mythwrought-alpha-civilization-20261203 --single-branch https://github.com/hdog960/Mythwrought.git mythwrought
cd mythwrought
node tools/devkit/continuity.mjs status
```

For an existing checkout, preserve local changes and fast-forward the canonical branch to the reported remote HEAD. The offline manifest checks the exact committed asset bytes, so use the shown clone setting before checking out source. If an existing checkout has converted line endings, preserve local changes and rehearse in a fresh clone with the shown setting. Use Node 24 or later, Git and GitHub write access for publication. Use Chromium with Playwright for browser checks and Python 3 for any existing tools that explicitly need it. Check Git authentication with the configured workspace connection before changing ownership. Keep credentials in the workspace's authorized authentication provider.

Read the [current checkpoint](developer-checkpoints/world-ascension.json), [active owner record](developer-checkpoints/active-development.json), [consolidated roadmap and dependency register](civilization/CONTINUATION.md), and [architecture and evidence index](developer-checkpoints/ARCHITECTURE_AND_EVIDENCE.md). The status command reads the checkpoint and owner record from the exact remote Git revision. Its outer `head` is the current published commit. The checkpoint's own `head` is the implementation commit being attested. Ownership and evidence commits can follow it without changing the tested game source.

For regular ChatGPT or a manual developer during a usage interruption, use the [Alpha manual handoff](developer-checkpoints/ALPHA_MANUAL_HANDOFF.md). It includes a copy-ready prompt and a patch workflow for read-only GitHub access.

## During development

The published owner record gives the active session ID. Retain that ID for the session, including across a context compaction. Before modifying a shared path or starting another implementation slice, verify the remote owner record and known HEAD. Keep the hard height and GPU limits, the original terrain and gameplay writers, source pins, and creator release approval. Read the inherited phase or gate before changing it.

At each substantial milestone, commit the tested implementation locally. Prepare a JSON record with `phase`, `done`, `remaining`, `blocker`, and `next` strings, plus `tests`, `files` and `recovery` arrays of strings. Use exact source commits, reproducible commands and committed evidence paths or authenticated permanent URLs. Add critical new reports or reproduction inputs before the implementation commit. Then publish the checkpoint.

```sh
node tools/devkit/continuity.mjs checkpoint --session SESSION_ID --expected LAST_REMOTE_HEAD --record milestone.json
```

The command validates the recorded owner, checks that local history advances the known remote commit, writes the checkpoint, and publishes it with an exact Git lease. The next remote writer sees both the implementation and checkpoint in one branch update. A competing or stale update is refused. Check the returned published HEAD with `node tools/devkit/continuity.mjs status`. Use the GitHub checkpoint for routine Business takeover. When an offline archive is needed, run `node tools/devkit/continuity.mjs handoff --handoff-zip PATH` or add `--handoff-zip PATH` to the milestone command. The ZIP verifies the exact published revision and can be rebuilt from GitHub. GitHub write privileges and the shared procedure govern participants who can invoke Git outside the command.

## Transfer ownership

1. The outgoing operator publishes its checkpoint and completes or explicitly records in-flight checks and any remaining local changes. It ceases implementation writes and releases to the incoming operator.

   ```sh
   node tools/devkit/continuity.mjs release --session OUTGOING_SESSION --to business --expected CURRENT_REMOTE_HEAD
   ```

2. The incoming operator runs `status`, checks that authority is vacant and names the incoming operator, and fast-forwards a clean local branch. It claims with a new session ID.

   ```sh
   node tools/devkit/continuity.mjs claim --operator business --session NEW_SESSION --expected RELEASE_HEAD
   ```

3. The recipient verifies the new published owner record before work. On the return trip use `personal` for both the destination and claim. One release or claim can win for each expected remote head. The other operator can read evidence while the branch is active.

## Recover an interrupted session

1. Read the newest remote owner record and checkpoint. Check for a pending workflow, completed push, GitHub change, or recoverable prior workspace before repeating interrupted work.
2. If the original session is accessible, preserve uncommitted work there in a local commit, finish the authorized checkpoint, and release normally. If the previous owner and local worker are unavailable, the creator confirms that the old operator ceased writing and explicitly authorizes recovery of the named remote head. Authority never expires automatically.
3. In a clean checkout of that exact head, record the interruption and creator decision. The authorization argument is a reference the recipient must verify before using the command.

   ```sh
   node tools/devkit/continuity.mjs recover --operator business --session RECOVERY_SESSION --expected VERIFIED_HEAD --authorization CREATOR_DECISION_REFERENCE --reason 'Creator verified that the prior session stopped before switching accounts.'
   ```

If the creator reassigns an unclaimed release to the other operator, use the same recovery command with the exact vacant release head. Record the creator decision and explain the reassignment in the reason. Recovery records the former recipient and claims authority in one leased update.

4. If useful incomplete work needs to survive an account cutoff, commit the relevant tracked and new files in an isolated snapshot based on the last verified canonical HEAD. Use the existing shared GitHub remote to publish the snapshot under a unique `refs/heads/recovery/mythwrought-alpha/SESSION/SEQUENCE` with `git push origin SNAPSHOT_SHA:refs/heads/recovery/mythwrought-alpha/SESSION/SEQUENCE`. Verify the exact ref and SHA with `git ls-remote origin`. Put an `UNVERIFIED` note in the snapshot with its qualified base, changed files, attempted checks and next command. Record the ref in the canonical checkpoint's `recovery` field when feasible. It grants no writer authority or release credit. The incoming session can fetch the exact recovery ref, inspect its diff against the stated base, and either leave it unused or reapply reviewed changes after acquiring the canonical lease. Preserve rejected local changes before conducting any recovery. A local-only change remains unavailable to the incoming account.

## Shared tool setup

From the canonical checkout, run `node tools/devkit/continuity.mjs status`, `node scripts/ci/build-stage-cache-manifest.mjs --check`, and `node --test tests/cross-codex-continuity.test.mjs` for a lightweight takeover rehearsal. Native tests and the offline manifest use Git and Node 24 or later. For installed browser tests, install the pinned dependencies used by the existing CI jobs.

```sh
alpha_tools=$(mktemp -d)
npm install --prefix "$alpha_tools" --no-save --package-lock=false --no-audit --no-fund playwright@1.58.2 pngjs@7.0.0
export NODE_PATH="$alpha_tools/node_modules"
"$alpha_tools/node_modules/.bin/playwright" install chromium
node tools/devkit/preview.mjs 4173
```

In PowerShell, create the tools directory outside the checkout, set `$env:NODE_PATH` to its `node_modules`, and use its `node_modules/.bin/playwright.cmd`. A locally installed Chromium can be selected with `CHROMIUM_EXECUTABLE_PATH` in place of a Playwright download. Run tests in a second terminal with the same dependency directory. Set `VEILREACH_ORIGIN` to the loopback origin and each output variable to a fresh path outside the checkout. Use separate ports and disposable browser profiles for concurrent tests. Existing authored-city packaging also uses `esbuild@0.27.2` when its packaging command requires it.

Fetch the frozen Builder ref for checks that take `BUILDER_CHECKOUT`. Use `git fetch origin refs/heads/dev/business/unified-builder-geometry-20261202`. Create a separate clean detached checkout of `adcdef7351e4c18a0129c50624cad4f7889e828b`. The source tools check the exact HEAD and require an unmodified Builder checkout. For before-and-after checks, supply a separate checkout of the pinned prior runtime commit. A shallow clone may need an additional fetch.

| Reusable workflow | Command and evidence |
| --- | --- |
| Authenticated craft construction and roads | `node tools/civilization/audit-pack1-lumberyard.mjs . BUILDER_CHECKOUT REPORT` compares the original Desert lumberyard against the v876 geometry and prepares it beside the authenticated Brassfan inn. For the installed compound, set `BRASSFAN_SEED=30231`, `BRASSFAN_STOCK_REPORT` to a fresh output and `BRASSFAN_COMPOUND` to the native report or pinned v900 compressed draft. Run `node tests/civ-reviewed-brassfan-browser.mjs` on the shared preview. Optional `BRASSFAN_COMPOUND_CAPTURE` takes a PNG filename prefix. For the standalone yard run `node tests/civ-original-lumberyard-browser.mjs REPORT OUTPUT_DIRECTORY`. The shared owner tests are `node --test tests/civ-village-connection.test.mjs tests/civ-pack3-placement-owner.test.mjs`. |
| Original lumberyard circulation | `node tools/civilization/audit-lumberyard-circulation.mjs NATIVE_DRAFT REPORT` runs the exact v900 compound to authored shade and freight positions using the native player and a resident-body probe. The pinned v900 compressed draft is sufficient. The JSON keeps local and full routes, default actor failures and the existing town-street replay setting separate. |
| Original Snowbud greenhouse draft | `node tools/civilization/audit-snowbud-branch.mjs BUILDER_CHECKOUT REPORT` repeats the exact native fit and signed-predecessor readback. Add `--survey` to repeat the original full-footprint search. Run `node tests/world-ascension-peaks-offline-browser.mjs --alternate-snow-stage=docs/developer-checkpoints/evidence/2026-12-12/v814-snow-38612-supplemental-stage.json.gz --snowbud-branch=REPORT` for the disposable offline seven-plot replay. Set `SNOWBUD_PICTURES` to a fresh directory for the exterior and interior captures. The original six-plot approval remains the predecessor. |
| Original stable doors | `node tools/civilization/audit-legacy-stable-doors.mjs BUILDER_CHECKOUT REPORT` verifies each inherited stable with its frozen source and records each unresolved variant. The existing `tools/civilization/pack-reviewed-city.mjs BUILDER_CHECKOUT GEOMETRY_DIRECTORY` uses esbuild 0.27.2 and the unpacked reviewed seed-42 inputs to rebuild the shared runtime. Existing archive bytes are retained when their payload is exact. |
| Bounded Civilization roles | `node tools/civilization/audit-required-role-offers.mjs PRIOR_CHECKOUT BUILDER_CHECKOUT REPORT` compares metadata from the frozen Builder source with v878 `ec414a0882f8ca37cd84fd00acda99e2b90bb01c`. The Icehook browser test takes `BRASSFAN_SEED=30231` and `BRASSFAN_STOCK_REPORT`. |
| Reviewed Civilization first launch | `node tests/world-ascension-peaks-offline-browser.mjs --alpha-preview-creation --single-reviewed-startup` creates a fresh origin and verifies all 36 original buildings, ten receipts and offline save readback. Use `--concurrent-first-launch` for two tabs and add `--delay-first-launch-activation` to exercise delayed marker delivery. Add `--reviewed-stage-fallback` to the single-tab mode to corrupt the Snow archive in that test page and exercise its native fitting path. Reports go to stdout. This runner manages its own disposable loopback port and browser profile. |
| Surveyed Aetherwilds and native flora | Set `AETHERWILDS_SURVEY_REPORT` to a fresh output and run `node tests/aetherwilds-surveyed-gateway-browser.mjs --plain-preview` for typed-seed entry, rod, original wildlife and existing v48 save recovery. `node --test tests/aetherwilds-surveyed-gateway.test.mjs` checks the original gateway and landing data. For the flora replay, `node tools/world-ascension/audit-aetherwilds-natural-flora.mjs REPORT` finds the original source identities. Set `AETHERWILDS_FLORA_COHORT` to that result and use the same browser runner without the flag. The same-seed v55 district regression uses `node tests/world-ascension-peaks-offline-browser.mjs --alpha-reviewed-stonebridle-west`. |
| Surveyed Aetherwilds regional mining | `node tools/world-ascension/survey-aetherwilds-regional-mining.mjs REPORT` searches original surface exposures around the approved regional flora surveys. `node tools/world-ascension/audit-aetherwilds-regional-mining.mjs REPORT` verifies the two placed source bindings and emits a stock replay fixture. Set `AETHERWILDS_MINING_COHORT` to the audit output and `AETHERWILDS_SURVEY_REPORT` to a fresh path. Run `node tests/aetherwilds-surveyed-gateway-browser.mjs --plain-preview` on the shared preview. The native reports use Node and the committed authoring, with fresh disposable JSON outputs. |
| Original Frontier spillways | `node --test tests/veilreach-expansion-cloudwell-spillway.test.mjs` runs real obstruction, drain, sidecar, cold reopen and reflow against all four original watercourses. Run `node tools/world-ascension/audit-breakwater-wash.mjs REPORT` for the native crossing and exact viewing route. Set `BREAKWATER_ROUTE` to that report, `WINDCUT_REPORT` to a fresh JSON path and optionally `BREAKWATER_IMAGE` to a PNG path. Run `node tests/veilreach-expansion-windcut-browser.mjs --breakwater-wash=27206` on the shared preview. The same browser runner with `--cloudwell-rim-fall=27206` checks the historical Cloudwell scope. |
| Outwash and Eyewall | `node tools/world-ascension/audit-frontier-spillway-routes.mjs REPORT` verifies both mounted courses, bridge approaches, local routes and original water rays. Set `FRONTIER_SPILLWAY_ROUTES` to the report and `WINDCUT_REPORT` to a fresh browser output for each case. Set `FRONTIER_SPILLWAY_PICTURES` to a fresh image directory when needed. Run `node tests/veilreach-expansion-windcut-browser.mjs --frontier-spillway=outwash-twin-bank` and repeat with `--frontier-spillway=eyewall-drain`. The existing native spillway suite covers all four original courses. |
| World Ascension placement and Adventure | `node tools/forgotten-depths/audit-occupied-volume.mjs PRIOR_CHECKOUT REPORT` compares the complete original volume with v877 `71ae39706f70cac35f9f503d3de809281492ea15`. Set `ALPHA_WA_ADVENTURE_REPORT` and run `node tests/world-ascension-ordinary-adventure-browser.mjs` for the installed save replay. Run `node tools/world-ascension/audit-dungeon-landing-route.mjs REPORT` to verify the lowest landing to original hub in both native directions. Set `ALPHA_WA_DUNGEON_ROUTE` to that report for the continuous installed walk and optional `ALPHA_WA_DUNGEON_IMAGE` to a fresh PNG path. |
| Original dungeon boss combat and loot | Run `node tests/world-ascension-peaks-offline-browser.mjs --alpha-oracle-lens-playthrough` for the original native route, stock Oracle fight and Lens claim. Run the same tool with `--alpha-generated-drowned-monarch` for the Monarch and independent gateway. These runs use their own loopback port and write evidence to stdout. The focused native checks are `node --test --test-name-pattern='grounded Oracle|all six original native boss' tests/manual-biomes/profile-world.test.mjs`. |
| Cave source and cold native generation | `node tools/world-ascension/audit-cave-source-owners.mjs PRIOR_CHECKOUT REPORT` verifies original cave coordinates. Run `node tools/world-ascension/probe-native-dungeon-admission.mjs RUNTIME_CHECKOUT REPORT v47:27051 v48:30248` for the site, original cut digest and cold time. Use fresh Node processes without competing benchmark work. |
| Ordinary creature ownership | `node --test tests/live-five-system-mobs.test.mjs tests/mobs/companion.test.mjs` checks the native owner. Set `ALPHA_NATURAL_CREATURE_REPORT` and run `node tests/ordinary-creature-ownership-browser.mjs` for the installed seed and injected refusal. |
| Attended livestock gestation | Set `GESTATION_SPECIES` to `cow` or `horse` and `GESTATION_REPORT` to a fresh JSON path. Run `node tests/livestock-gestation-browser.mjs` with the shared loopback preview. Each isolated installed run starts from a prepared owned pair, uses the original timer, and verifies both cold offline reopens. `node --test tests/mobs/roster-persistence.test.mjs tests/live-five-system-mobs.test.mjs` covers the native owner and write refusal. |
| Garden-Court clinics | `node tools/civilization/audit-garden-court-route.mjs REPORT` reads the two original paved wards. `node tools/civilization/audit-new-reviewed-city.mjs --temperate --offline --reviewed-archive --garden-court` exercises the installed city and reports to stdout. Set `MW_TEMPERATE_ORIGIN` and `MW_TEMPERATE_REPORT`, then run `node tests/civ-reviewed-v55-temperate-town-browser.mjs --healing` for the historical town scope. |
| Reviewed school staff | `node tools/civilization/audit-cloverbridge-route.mjs REPORT` authenticates the vendored Builder source and original v392 city archive, then runs both native movement controllers. `node tools/civilization/audit-new-reviewed-city.mjs --temperate --offline --reviewed-archive --cloverbridge` tests staffed access and cold workday recovery and reports to stdout. Set `MW_SCHOOL_ORIGIN` and `MW_SCHOOL_REPORT` for the existing shared preview, then run `node tests/civ-reviewed-v55-desert-schoolhouse-browser.mjs --teacher` for Saffrongate. |
| Cloudwell snowline fauna | `node --test --test-name-pattern='Cloudwell Wallrunner' tests/veilreach-expansion-surveyed-source.test.mjs` verifies the exact v92 support, original climb and continuous player route. With the shared preview and `FRONTIER_FAUNA_REPORT` set, run `node tests/frontier-fauna-achievements-browser.mjs --cloudwell-pad-scale` for the installed guard, original climb, grounded approach, Pad Scale and exact offline receipts. Use `--cloudwell-retreat` for the guard and retreat alone or `--cloudwell-wallrunner` for the alternate grounded sighting. Omit those flags and set `FRONTIER_FAUNA_LAYOUT=windfold-chain` and `FRONTIER_FAUNA_PLAN=docs/developer-checkpoints/evidence/2026-12-12/v809-frontier-fauna-native.json` for the original paired Windfold regression. |
| Cold Sampler handcraft | Set `FRONTIER_FRAME_PLAN` to `v822-native-windfold-frame.json`, `FRONTIER_DEW_PLAN` to `v826-native-frontier-field-owner.json`, and `FRONTIER_ATMOSPHERE_PLAN` to `v838-native-frontier-atmosphere-materials.json` in `docs/developer-checkpoints/evidence/2026-12-12`. Set `FRONTIER_ATMOSPHERE_LAYOUT=cloudwell-ring` and `FRONTIER_FRAME_REPORT` to a fresh output. Run `node tests/frontier-frame-browser.mjs --cloudwell-cold-sampler` on the shared preview. Omit the flag and clear the atmosphere variables for the original Field Vial and Filled at Dawn regression. |

Native commands above require Node and the specified Git checkouts. Browser commands use the shared preview and pinned Playwright installation. Each rerun uses fresh output and retains the original evidence separately. Use the active checkpoint and owner records to identify additional scoped tools and reports. GitHub write permission, authorized access to any pinned private sources, and the creator’s physical device are separate from the clean-checkout proof.

## Business Codex continuation prompt

> Fetch `hdog960/Mythwrought` branch `dev/business/mythwrought-alpha-civilization-20261203` and run `node tools/devkit/continuity.mjs status`. Read the reported checkpoint, ALPHA_REMAINING_WORK and the shared tool setup here. Inspect any recorded UNVERIFIED recovery ref separately. Confirm Personal ceased canonical writes, then claim its recorded release or use creator-authorized exact-HEAD recovery after an interruption. Restore the tools needed for the checkpoint's `next` command, execute it, and publish the next verified milestone through the same lease. Keep the final physical iPhone and production gates.

## Personal Codex continuation prompt

> Resume the consolidated Mythwrought Alpha 1.0 in `hdog960/Mythwrought` on `dev/business/mythwrought-alpha-civilization-20261203`. Read `docs/CROSS_CODEX_CONTINUITY.md`, the current checkpoint and draft PR #564. Run `node tools/devkit/continuity.mjs status` against GitHub. Confirm that the outgoing Business session ceased writing and released to Personal. If it stopped unexpectedly, use only the creator-authorized recovery procedure. Claim with a new Personal session ID, continue the checkpoint's next implementation task, and publish durable milestones with the continuity tool. Preserve every inherited workstream, acceptance gate and release approval.

The local cold-start rehearsal is separate from a live exchange between the two Codex accounts. Confirm each real account has repository write access and record its first successful claim and checkpoint before calling the transfer qualified across accounts.
