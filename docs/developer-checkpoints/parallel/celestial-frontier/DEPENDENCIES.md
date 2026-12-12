# Celestial Frontier dependencies

## CF-01 · Register the surveyed upper provider in a fresh world profile

**Owner** UNI. **Status** The route-only v4 source is integrated as v56 at canonical checkpoint `5247b1abe71fd68cd8cbbe7127701ea63dedb3e0`. Windcut Hollow is also mounted in v57 at `58150498ade235dbd2c500f012f7b7d1b9ab59ea`. Needlewalk and later upper-source profiles await admission. **Source** `src/veilreach-expansion/surveyed-source.mjs`.

- Reserve a fresh world-generator identity in `src/environment-ground.mjs`. Keep v53, v54 and v55 routed to their existing profiles, regardless of save age. Keep current public profile selection in place until the coordinated admission.
- In `src/manual-biomes/profile-world.mjs`, compose the lower natural source and original V2 upper terrain before selecting Frontier sites. Call `openSurveyedCelestialFrontierSource(seed, natural)` with a read-only, edit-free terrain view that supplies `get` and canonical `getPack2State`. Preserve existing generated dungeon/Underworld authorities, authored terrain handling and Peaks sky-clearance requirements. Keep the resulting upper provider and route sites stable for the lifetime of the world.
- Reuse the existing `celestialFrontierGate` / `celestialFrontierRavine` getters, ordinary Jump, exploration-map observations, Artifice receipts and terrain-save projection. If landings or source dependencies change, requalify; do not alias the old source identities to a new layout. The route-only increment uses upper identity v4. The cave increment uses v5 with the explicit `windcutHollow` option. The existing Gleamstep harvest module and Advanced inventory UI currently check v55 directly and require a scoped extension for the new profile.
- In the shared launch and PWA paths, add the one new module and its import closure to the normal cache inventory for the eventual qualified candidate. Follow #492 for the final normal world flow. A development candidate may use the existing internal profile selector.
- Run `node --test tests/veilreach-expansion-*.test.mjs`. In the mounted candidate, create 27070, 27193 and 27206 using the ordinary seed input. Measure route generation cost and native owner limits. Replay at least Windcut and both Gleamstep directions with stock Survival movement and touch controls. Verify grounded map markers, offline cold reopen and original dungeon sockets for the cohort. Reopen existing v53, v54 and v55 slots and compare their original route coordinates and edit bytes.

The disposable loopback patch is [frontier-mount-rehearsal.patch](frontier-mount-rehearsal.patch), SHA-256 `87a0daa6b10c506755795bdfeffef32ffe1480691c670de6e912b35828354c5c`. To reproduce, use a disposable checkout of `b047197df057a33638982b5134b74cea58fa41ac`.

1. Apply the patch with `git apply <path-to-frontier-mount-rehearsal.patch>`.
2. Run `node scripts/ci/build-stage-cache-manifest.mjs` and then repeat it with `--check`. The recorded package contained 994 verified cache assets.
3. Install `playwright@1.58.2` without saving it to the project manifest. With Chrome installed, run `node <path-to-rehearse-windcut-browser.mjs> <rehearsal-checkout> 27070`. Append `--offline-only` to test the ordinary map and cold reopen without repeating the traversal route.

Use fresh integration checks before shipping. The rehearsal mounts Frontier after generation and leaves shared Peaks capturing the earlier V2 occupancy view. Final admission needs an explicit authoritative site reservation and a fresh audit of affected Peaks and landmark footprints. Existing pinned coordinates happened to pass the cohort. The final profile must also have independent survey startup/performance measurements on the target device.

## CF-02 · Map and quest observations

**Owner** UNI Adventure and Navigation. **Status** Requested in the Frontier branch.

- v57 calls `observeWindcutHollow` from `src/exploration-map.mjs` under the same Survival, residency and normal map policy as the inherited landmarks. It reserves the label and bounded marker in `src/navigation00/navigation-observation-catalog.mjs`. Test a grounded chamber visit, prior slot preservation, and refusal of removed roof, player-built substitutes and unloaded voxels.
- Admit `frontierSurveyQuests` with the existing Quest and Gameplay Transactions owners. Publish the actual source bindings for verified Survival site visits, examined rooted plants, complete route traversal and Artifice receipts. The visit events require a current native witness even when the map already contains the landmark. A crossing must start and end at opposite original landings in a single Survival run. A crafted item in inventory and a stale map marker are insufficient without their respective live owner evidence.
- Unlock each lore entry through the normal journal only after verified quest settlement. Replay and wrong-source rejection remain under the existing quest engine. The fourth quest consumes existing Plant Fiber through its ordinary Artifice recipe.

## CF-03 · Wildlife and flora admission

**Owner** UNI MOB, Gathering and Artifice. **Status** Requested in the Frontier branch.

- The MOB species normalizer caps depth at Y32. The population region gate uses the legacy depth section resolver, and existing world-query collision must be verified against Frontier native materials. Extend only the canonical owners for physical aerial bands, upper-section residency and source-derived habitats. Register the three scoped meshes through `createLiveMobRenderer` so the original GPU model caps remain in force. Add actual perch, flight, territorial reaction and hostile rush qualification and preserve the public wildlife profiles.
- Register Flora IDs through the existing shape lookup, reuse `sampleFrontierFlora` against unedited terrain, and bind live harvest support checks to the existing timed Gathering projection. Reserve the four plant-derived and three creature-derived resource identities with Artifice and qualify the documented uses before counting them in the quota.

## Further admissions

| Scope | Owning interfaces and expected handoff |
| --- | --- |
| Natural plants and materials | UNI, Gathering and Artifice coordinate symbolic resource IDs, tool requirements and canonical harvest/craft receipts. Use the qualified Gleamstep rush receipt lifecycle as the existing integration pattern. |
| Wildlife and encounters | UNI authorizes creature catalog, habitat spawning, locomotion, damage, death/loot and persistence. Frontier supplies species, appearance, habitat and encounter behavior descriptions. |
| Dungeons and adventure | UNI authorizes dungeon mounting and the existing room/progression, quest journal, reward and save contracts. Frontier supplies layout, ownership boundaries, authenticated event inputs and testable reward proposals. |
| Runtime and acceptance | UNI owns normal world admission, browser/PWA packaging and the final candidate. Creator assistance is needed for the physical target-iPhone gate. |

## CF-04 · Needlewalk, Relay and Survey Vault

**Owner** UNI world generation, Dungeon and Adventure. **Status** Requested in the Frontier branch.

- The v6 source opts into Needlewalk using `openSurveyedCelestialFrontierSource(seed,natural,allowSite,{needlewalk:true})`. The same guard is checked for the satellite footprint. Use `openNeedlewatchSource(seed,natural,allowSite)` for the composed Relay and sealed vault provider under its separate exact upper identity. Reserve its surveyed footprint with the same lower world, upper owner and preserved Peaks rules as CF-01. The v4 and v5 source identities retain their prior geometry. The branch's disposable Chromium evidence pins v5 only.
- Admit `planNeedlewatchRelay(source)` through the existing versioned authored-terrain path. Restrict writes to qualified source-air cells and preserve the natural stone foundations. Recheck entrances after Blueprint, navigation and source edits. Use its sighting point and inscription through canonical Discovery and Adventure.
- Mount `planNeedlewalkVault(source)` as the cave-linked aerial Dungeon layout. The existing Forgotten Depths graph validator and geometry paging assume 80–180 rooms and negative sections. Extend the existing Dungeon authority with a bounded aerial layout admission and physical-section adapter. Preserve the existing Underworld profiles and save schema.
- Protect the full hidden panel until the original puzzle owner verifies the four dial settings and commits its receipt. Use the original spike-floor trap and combat authorities for the counterweight lane, keep the wall bypass and cooldown reset, and settle the proposed relic once through Artifice. Use the provided stair for safe return on both paths.
- Reproduce scoped geometry and traversal with `node --test tests/veilreach-expansion-needlewalk*.test.mjs`. Then qualify real trap activation/reset, the actual four settings, journal discovery, reward settlement and offline save recovery in the mounted candidate.

## CF-05 · Artifice recipes and equipment effects

**Owner** UNI Artifice, Gathering and Gameplay Transactions. **Status** Requested in the Frontier branch.

Admit the symbolic-to-candidate bindings and `frontierRecipes` in `src/veilreach-expansion/frontier-recipes.mjs` using the existing item and craft catalogs. Bind the exposed seams from `frontier-minerals.mjs` through the canonical Mining, material and Artifice owners. Validate native and resident provenance before awarding the resource. The scoped recipe preview advances no live inventory. The registered output definitions need validated capacity, icons, unlocks and effect owners.

- Bind the Hollow lantern to the existing light state and the available live player slot. Bind the wind reader to a current, clear and naturally supported updraft witness. Sealant-lined gaiters and fern dressing require the original hazard and health owners.
- Apply harvesting, creature drop and craft receipts to the same profile-specific inventory. Reopen an existing v55 slot and a fresh Frontier slot to verify separate authentic receipts and replay-safe debits. Paired creature resources require the expected natural spawn and verified source response before settlement.
- Run `node --test tests/veilreach-expansion-frontier-recipes.test.mjs` and qualify the acquisition-to-use loop after all three item effects are mounted.

## Needlewatch stock browser rehearsal

Use disposable canonical checkout `5247b1abe71fd68cd8cbbe7127701ea63dedb3e0`. Overlay only the six Frontier modules `source.mjs`, `surveyed-source.mjs`, `windcut-gate.mjs`, `needlewatch-source.mjs`, `needlewatch-relay.mjs` and `needlewalk-vault.mjs` from satellite commit `ca5d4107422fe5cd021719e3b38d614fe72ce0c0`. Apply [needlewatch-mount-rehearsal.patch](needlewatch-mount-rehearsal.patch), SHA-256 `332d3a09d9683317078d4d6b5cb438650139de7fa00de3344169128fe8848da3`, in that disposable checkout. Run `node scripts/ci/build-stage-cache-manifest.mjs` and the same command with `--check`. Both report 997 assets. Install `playwright@1.58.2` without saving it to the project, then run `node <path-to-rehearse-needlewatch-browser.mjs> <rehearsal-checkout> 27206` with Chrome available. [Exact rehearsal result](browser-rehearsal-needlewatch-27206.json)

The stone panel remains sealed in this rehearsal. Canonical trap/disarm, puzzle/door admission and artifact settlement need a further mounted gameplay witness before dungeon qualification.

## CF-06 · Forest planting, protected regrowth and the Needlewatch mystery

**Owner** UNI world generation, Gathering, Adventure and Artifice. **Status** Requested in the Frontier branch.

- Use `openNeedlewatchForestSource` only for a fresh world profile with its separate upper identity. Follow the same site clearance signature as v56 and add the Frontier tree module to the receiving profile's normal cache inventory. Existing Needlewatch terrain stays available through its own upper-source identity.
- Let the ordinary block action and native supported-cell projection handle the cut. The Frontier planner computes only connected vegetation and a refill candidate. Bind regrowth to the existing owner-verified harvest receipt, exact profile identity and world-day clock. The owner must verify fresh terrain and actor occupancy again when it applies the projection. Preserve earlier explicit edits and refuse removal of unowned or replaced cells.
- Admit `needlewatchMysteryQuests` after the original survey chain. The puzzle and reward inspection steps need an owner-confirmed record in the current vault and profile. A player who completed the puzzle earlier should still be able to inspect its settled state from the actual room. Register the chapter texts through the canonical journal after verified quest completion.

## CF-07 · Warden encounter and achievement settlement

**Owner** UNI MOB, Combat, Adventure and Artifice. **Status** Requested in the Frontier branch.

- Register the Needlewatch Warden after a verified original Relay inscription visit. Admit its arena and scoped model through the existing actor owner and physical upper-section residency. Treat the guarded lunge and ward pulse as proposals to the canonical damage authority. Preserve the safe retreat lane, original health and defeat ownership, and a single persistent vane reward.
- Register the achievement definitions only against the listed owner-confirmed receipts in the correct world generation and actor scope. For Weathered Seams, require all three distinct original mineral resource IDs. For Green Return, require completed native renewal from each tree species. Journal display, one-time settlement and replay remain with the canonical owner.

## CF-08 · Native habitat input and the measured return-route witness

**Owner** UNI MOB, Adventure and movement admission. **Status** Requested in the Frontier branch.

Bind `readFrontierHabitat` to the original bounded world query and current upper-section residency. The returned habitat supplies content references for flora, creature placements and environmental resources. Shared admission still validates collision, source provenance and non-player terrain before a spawn.

Bind `qualifyGleamstepCrossing` to a single active route attempt in the existing movement and journal owners. Supply contiguous committed poses and a callback which verifies their current world, actor, Survival controls and source revision. Consume only the returned direction and endpoints in the appropriate quest objective. Reusing an old map marker alone cannot authorize a crossing receipt.

## CF-09 · Gleamstep Lens mount and discovery

**Owner** UNI world generation and Navigation. **Status** Requested in the Frontier branch.

Mount `openGleamstepLensSource` only under a fresh world profile. Preserve the two mapped surface updrafts, both exits from the ravine, the existing harvest receipt owner and all earlier source identities. The Lens is inside the surveyed ravine footprint. Its layout omits original rush cells only when the corresponding original support is cut in the new source. Qualify the normal supported-cell edit projection and leave earlier saves pinned to their original terrain.

Use `observeGleamstepLens` from the ordinary exploration map with the current Survival and residency guards. Require the live supported floor, chamber air and roof. Verify both paths back to their native surface exits, unedited marker provenance and offline map/save recovery. The native fixture is `node --test tests/veilreach-expansion-gleamstep-lens.test.mjs`.

## CF-10 · Archipelago provider and access

**Owner** UNI world profiles, Surface and Peaks site clearance, movement and Navigation. **Status** Requested in the Frontier branch.

Mount `openFrontierArchipelago(seed, natural, id, allowSite)` through the normal seed flow under a fresh receiving profile. Route only known `archipelagoLayouts` IDs and pin the selected upper source with the world's existing profile identity. Each invocation considers one archipelago layout. It may decline placement when no bounded candidate passes the inherited footprint, host clearance and dry launch checks. Preserve earlier profiles and provide the same Surface and Peaks site guard used by canonical v57.

Attach `readArchipelagoLift` to the existing wind callback after the surveyed Gate and Gleamstep handling. Let the existing movement owner control ascent and descent. Use the admitted source's approach position for the ordinary exploration map. Keep discovery tied to current source and resident original supports. Verify pristine and edited save replay, the absent-site case, slot reopen without network, and the accepted rendering caps through the receiving profile. The isolated native recipe is `node --test tests/veilreach-expansion-archipelago.test.mjs`. It uses the original Pack 2 world for the 24 continuous Survival circuits on seed 27206.

## CF-11 · Archipelago caverns and discovery

**Owner** UNI world profiles and Navigation. **Status** Requested in the Frontier branch.

Use `openFrontierCavern(seed,natural,id,allowSite)` only for a receiving profile that explicitly selects a cavern edition of the applicable archipelago. Preserve the original archipelago identity and inherited terrain in earlier profiles. The three cave plans are guarded native cuts with supported floors and retained overhead stone, and the provider can decline a plan when eligible host geometry is absent. Use the ordinary archipelago wind callback for the approach and the existing world edit owner for modifications to rock and air.

Bind `observeFrontierCavern` to the grounded Survival and resident-source gates of the exploration map. Validate the three routes and the native floor and roof witnesses, including the refusal cases for missing or player-edited supports. Reopen the earlier and new profile slots offline with their original identities. The native fixture is `node --test tests/veilreach-expansion-frontier-caverns.test.mjs`.

## CF-12 · Ecosystem distributions, archipelago forest and botanical harvest

**Owner** UNI world profiles, Gathering and Artifice. **Status** Requested in the Frontier branch.

Open the optional `openArchipelagoForest` source under a pinned forest profile. Preserve the prior Needlewatch tree plans and all earlier source identities. Use the projected native dependent cells during ordinary tree harvest and the existing `planFrontierTreeRenewal` guard. Test resident original roots, leaf removal and offline edit replay before admitting the profile.

Use the twelve terrain-backed `frontierEcosystems` and bounded `planArchipelagoFlora` patches for admission. The existing plant registry owns numeric blocks. Use `sampleArchipelagoFlora` to validate native geometry, including the original support, along with the selected patch plan to identify admitted cells. Map the confirmed symbolic material to the canonical inventory registry and consume the original harvest receipt when requesting `planArchipelagoPlantRenewal`. Verify ownership, timing, reload, occupancy refusal and settlement replay through Gathering. The source contributes original placement and renewal eligibility. Canonical owners settle and persist all action results.

## CF-13 · Archipelago minerals and resource processing

**Owner** UNI Gathering, Artifice and Navigation. **Status** Requested in the Frontier branch.

Use `sampleArchipelagoMineral` and `observeArchipelagoMineral` on the selected original archipelago source. Each of the nine new seams binds its authored host geology, deposition band, seed roll, dry accessible surface and tool. The existing action owner must verify the original resident block, reject player substitutes, settle the registered material once and preserve the saved edit. Retain the prior three mineral candidates and compare the twelve authored mineral identities against the receiving catalog before assignment.

Register `archipelagoMaterialBindings` and evaluate `archipelagoRecipes` with the earlier preview-reviewed Frontier recipes. Verify one eligible mineral and one plant through the ordinary inventory, processing and offline reopen path before enabling the rest. Admit the proposed scriber, graded sight and compass through the existing canonical tool and Navigation owners. Scope and owner evidence remain separate from the local preview count.

## CF-14 · Frontier architecture and grounded inscriptions

**Owner** UNI world profiles, Master Builder and Navigation. **Status** Requested in the Frontier branch.

Review the twenty-one original `archipelagoStructures` definitions against reserved Master Builder identities and their authored locations. Select `openArchipelagoStructure` under an explicitly pinned receiving profile that preserves the base archipelago and all prior source versions. Each blueprint has a supported build footprint, a physical approach and a safe return route. Placement declines when the original terrain or host reservation fails.

Pass `observeArchipelagoStructure` through ordinary grounded map and inscription discovery. Confirm original resident footings and the blueprint's signature block, then use the verified receipt in the canonical journal. Reopen a pristine slot and a deliberately edited slot to verify geometry, recovery and map provenance. The scoped native fixture is `node --test tests/veilreach-expansion-archipelago-structures.test.mjs`.

## CF-15 · Native archipelago dungeon editions

**Owner** UNI world profiles, Dungeon, Adventure and Artifice. **Status** Requested in the Frontier branch.

Select `openArchipelagoDungeon` under a fresh pinned source profile. Retain original stone at the hidden panel until the Dungeon owner settles the associated puzzle. The supplied plans contain supported room coordinates, authored corridors, retained door cells, the canonical trap definition, puzzle stations and a unique relic request. Use the existing dungeon runtime for applied hazards, puzzle state, panel projection and persistent reward delivery.

Use `observeArchipelagoDungeonReward` only after the existing authenticated Survival, profile and residency checks. Resolve its puzzle settlement against the current owner state and require the resident projected panel and original room floor. The detached fixture exercises all 24 rooms, four trap behavior configurations and the four stock puzzle reducers. It simulates door projection after settlement and leaves the production door and item claims with their owners. Verify ordinary play and offline reload before admitting each layout.

## CF-16 · Upper wildlife native residency and population

**Owner** UNI MOB, ecology and Gathering. **Status** Requested in the Frontier branch.

Review the 24 species in `archipelagoWildlife` and their optional `createArchipelagoWildlifeModels` mesh catalog. Use `findArchipelagoWildlifeSite` with the selected original upper source, the receiving world query and a canonical original-support witness. Validate the final native source revision and residency under the existing engine limits before taking an active population slot.

The branch copy of `src/mobs/species.mjs` validates habitat depth through Y32. `src/mobs/ecology.mjs` compares that value directly to the physical pose in `spawnEligible`. Add a scoped upper habitat binding in the original owner path so the same physical pose, encoded upper source generation and habitat identity remain valid through collision and spawn checks. Preserve existing surface and cave species ranges. The detached test uses the original explicit engine spawn to qualify the body and locomotion and confirms that the present natural ecology gate rejects the upper location. Review species motion, perches, instincts, organic item acquisition and profile persistence in the normal game before claiming population admission.

## CF-17 · Frontier expedition quest and lore admission

**Owner** UNI Adventure, Dungeon, Navigation, Gathering and Artifice. **Status** Requested in the Frontier branch.

Offer the five `frontierExpeditionChains` only in their named source edition. Preserve the earlier Windcut and Needlewatch survey definitions. Each expedition declares the source identity that physically contains its rooms, puzzle and materials. Bind the original resource action receipts and exact native room and island witnesses to the current actor, world generation and active quest objective. Use `observeExpeditionIsland` and `observeExpeditionRoom` only after the receiving Adventure owner verifies ordinary Survival, current residency and committed movement. For hidden rooms, consume the owner's released-panel projection.

Register `frontierExpeditionLore` against real quest completion receipts. The ten collections describe cross-arc relationships without requiring progress from another save slot. The `frontierMysteryLinks` catalog can link the corresponding lore in the journal. Verify settlement and stale, wrong-generation and offline replay through the original owners. The native source and Adventure fixture is `node --test tests/veilreach-expansion-frontier-expeditions.test.mjs`.

## CF-18 · Commissions, timed scenarios and archipelago crossings

**Owner** UNI Adventure, Navigation, existing Sky clock, Dungeon, MOB and Gathering. **Status** Requested in the Frontier branch.

Register `frontierCommissions` alongside `frontierExpeditionChains` after the respective editions are admitted. The complete authored catalog covers all six quest categories. Retain canonical Survival and current-world settlement. Grounded island and room observations, supported ruin discovery, native material actions, verified trap warnings and actual creature encounters must provide the exact source references in the commission catalog.

Only evaluate `proposeFrontierScenarioOutcome` with current-world authoritative observations from ordinary activities. Verify the original island opening witness, the Sky clock window and the later source-specific completion under the same actor and world profile. The host owns the active attempt, scoped revision, reward policy and persistence. Use `qualifyArchipelagoSegment` to verify a named directional physical span from a contiguous Survival trace with a current original midspan witness. The isolated fixtures exercise all 24 openings, refusal and replay behavior, 80 quest definitions and a steep crossing both ways. Stock admission and offline event replay remain in the receiving queue.

## CF-19 · Expanded archipelago cave catalog

**Owner** UNI world profiles and Navigation. **Status** Requested in the Frontier branch.

Apply the CF-11 admission contract to the fifteen `frontierCaverns` definitions. The twelve additional native cuts are versioned under their own candidate source identities. Preserve the first three cave identities and previously admitted Windcut and Gleamstep terrain. Confirm ordinary cave entry and exit, original floor and roof, an edited or unloaded refusal, and exact offline slot recovery in the chosen edition. The native traversal fixture covers the whole current cave catalog through the original movement and source contracts.

## CF-20 · Complete authored Frontier wildlife catalog

**Owner** UNI MOB, ecology, Gathering and Animation. **Status** Requested in the Frontier branch.

The CF-16 host contract applies to the complete combined catalog of `frontierWildlife` and `archipelagoWildlife`. The 21 additional species exercise the same original supported-perch, health, native collision and animation interfaces. They add distinct diets, inactive windows and territory ranges. Validate each species against the canonical resident limits, actual movement in its original habitat, reward acquisition and offline recovery. The isolated species fixture exercised 45 stock engine bodies and their scoped locomotion without registering a new runtime authority.

## CF-21 · Native groundcover catalog

**Owner** UNI world profiles, vegetation registry and Gathering. **Status** Requested in the Frontier branch.

Admit `archipelagoGroundcover` through the existing natural block registry and selected terrain profile. Use `planArchipelagoGroundcover` with original source cells and preserve the earlier harvest patch reservations, connected tree support and open traversal axes. The additional forms describe rooted groundcover rather than new material rewards. Complete visual and geometry qualification through the original admitted renderer and verify native provenance across ordinary edits and profile reloads. The local fixture verifies all 31 additional geometries and bounded placements.

## CF-22 · Lattice Sound browser rehearsal

**Owner** UNI world profiles, Renderer, Navigation and PWA. **Status** Rehearsed in the disposable loopback checkout.

Prepare a clean detached checkout at canonical `de5e77f7df5e399feb91059457849047a14df86e` with Frontier source `433491938147a485115b0674dbfcc90d76ed3a61` available in the same repository. Run `node mount-archipelago-rehearsal.mjs <checkout>` from this evidence folder. The mount injects the two scoped geometry modules, routes the existing upper host through its protected Peaks guard and registers a temporary local profile. It regenerates shell pins without altering production history.

Set `FRONTIER_PLAYWRIGHT_ROOT` to a local package directory containing Playwright, then run `node rehearse-archipelago-browser.mjs <checkout>`. Use `--offline-only` to verify the same mounted profile and namespaced save paths without repeating the traversal. The [traversal receipt](archipelago-browser-traversal.json) covers one native-launch setup and the complete perimeter under stock controls. The initial save probe looked for a raw key in an isolated Mountain V8 session. The independent [offline receipt](archipelago-browser-offline.json) covers the corrected key, both recovered slots, original upper data and the installed worker. No target-phone or canonical admission claim follows from the desktop runs.

## CF-23 · Archipelago encounter arenas and original combat authority

**Owner** UNI MOB, Combat, Dungeon and Artifice. **Status** Requested in the Frontier branch.

Admit the six major and six smaller `frontierEncounters` only in the matching physical archipelago. Use the original grounded witnesses and supported arena / retreat plan. Bind the existing combat owner's actor, revision, attack clock, warning and scoped action observations to `readFrontierEncounterHazard`. Retain clipping, cell residency and the defined rest route. The projected tiles are input to the original damage owner. Observe only owner-confirmed defeat through `observeFrontierEncounterDefeat` and route the single bound reward through the existing inventory and persistence transaction. The shared dungeon encounter registry presently uses FD-specific identities, so an authenticated upper encounter binding is needed for admitted lifecycle behavior.

## CF-24 · Complete authored boss and miniboss catalog

**Owner** UNI MOB, Combat, Dungeon and Artifice. **Status** Requested in the Frontier branch.

Apply CF-23 to the full 29 archipelago encounter plans and the separate Needlewatch Warden. The active source and its named original grounded site must match the planned encounter. Consume `observeFrontierEncounterActivation` only through the current host and use the original combat, navigation, rendering and settlement paths. Verify each encounter's attack warnings, counterplay, safe retreat and re-entry, damage resolution, persisted defeat and a single original relic in normal gameplay.

## CF-25 · Expanded aerial dungeon catalog and separate hidden panels

**Owner** UNI world profiles, Dungeon, Adventure and Artifice. **Status** Requested in the Frontier branch.

Apply CF-15 to the twelve `archipelagoDungeons` and preserve Needlewalk Survey Vault's existing path. Use each plan's `secretRooms` to bind its independently closed native panel, discovery path and resident check. The primary reward remains bound to its designated chamber. The old primary door fields remain available to the initial four mounted candidates. Verify each panel through the Dungeon owner's committed projection and the original save, provenance and offline mechanisms.

## CF-26 · Rare material provenance and field tools

**Owner** UNI Gathering, Navigation, original Sky clock, MOB and Artifice. **Status** Requested in the Frontier branch.

Use `observeAncientFrontierMaterial` against the matching mounted structure and its original signature block. Use `observeAerialFrontierMaterial` on the current original terrain with the authenticated Sky clock phase, supported resident cell and an admitted Field Vial action. Use `observeArchipelagoOrganic` with the original inhabitant, source generation and trusted shed or encounter yield. Settle each acquisition through the original inventory and world-edit owner.

Mount `frontierFieldBindings` and `frontierFieldRecipes` after reviewing the earlier Artifice receipts. The Field Vial is the common-material entry to the environmental path. Verify fresh and reopened worlds, authentic Mining or Gathering, exactly-once material settlement and the proposed tool effects through the ordinary authority.

## CF-27 · Forty Frontier achievements

**Owner** UNI Adventure, Progression and the contributing activity owners. **Status** Requested in the Frontier branch.

Register the initial `frontierAchievements` and the 36 `frontierProgressAchievements` through the original progression owner. Resolve all required receipts in the current world, profile, generation and actor scope. Use `proposeFrontierAchievement` with the authenticated canonical receipt and prior-claim readers, then settle the achievement and optional notification transactionally in the host. Verify stale and wrong-scope receipts, multiple independent witnesses, existing saves and offline idempotence.

## CF-28 · Complete authored aerial dungeon catalog

**Owner** UNI world profiles, Dungeon, Adventure and Artifice. **Status** Requested in the Frontier branch.

Apply the CF-15 and CF-25 receiving contracts to all 24 authored layouts and the corresponding original rewards. The later plans add independently closed panels and nine distinct multilevel routes. Preserve the primary reward binding and current original world geometry. Use the existing Dungeon owner for real hazard release, puzzle commits, individual panel projection, world edits and scoped quest and reward recovery. Verify exact profile and actor continuity for each admitted layout and repeat the representative offline and mobile path once the owner mounts it.

## CF-29 · Additional supported archipelago architecture

**Owner** UNI world profiles, Master Builder and Navigation. **Status** Requested in the Frontier branch.

Apply CF-14 to the additional 24 `archipelagoStructures` definitions. They fit named rock positions with verified footings and staged sighting platforms, court paths and return lanes. Preserve earlier exact source versions and admit observations only against original resident signature blocks. The native blueprint test covers all 45 archipelago plans and the prior Needlewatch Relay test remains independent.

## CF-30 · Complete authored equipment and artifact catalog

**Owner** UNI Artifice, Gathering, Adventure, Navigation and Combat. **Status** Requested in the Frontier branch.

Review `frontierSpecialistRecipes` through the existing Artifice and tool effect authorities. The 26 specialists have bounded effects, original inputs and capability types. Verify each actual use and settled recipe under the ordinary inventory and edit path. Register the six `frontierCaveRelics` only in their named source editions. Use `observeFrontierCaveRelic` against the original supported resident cavern and an authenticated inspection before awarding its original bound item. Preserve dungeon and encounter relics as separate artifact identities.

## CF-31 · Sculpted island forms and geology

**Owner** UNI world profiles, World Ascension, Navigation and Rendering. **Status** Requested in the Frontier branch.

Review the 42 separate landform providers from `openFrontierLandform` through the existing profile owner. Each has its own deterministic authored footprint, upper section occupancy and surveyed dry approach. Preserve its exact source version and historic archipelago layouts, sections and saved edits. The stock fixture covers seed 27206 and one resident mesh section per form. Authenticate individually eligible geological formations. Broader seed, browser, v512 renderer budget and physical device results remain open.

## CF-32 · Traversal challenges, hazards and hidden discoveries

**Owner** UNI Navigation, Survival, Adventure and Dungeon. **Status** Requested in the Frontier branch.

Bind all twelve authored challenges to ordered directional observations from CF-18. Use the physical side exposure read with authored route directions through the canonical Survival owner. Preserve movement, damage and edit authority in the host. Bind each hidden discovery to current original cave or room verification, preserving the individually released panels. Settle completed proposals in the canonical journal with the host save scope. Verify cross-generation, wrong actor, incorrect order and restart cases.

## CF-33 · Complete natural cave catalog

**Owner** UNI world profiles, World Ascension, Navigation and Adventure. **Status** Requested in the Frontier branch.

Use the CF-19 receiving contract for the 31 additional original native cave editions. New passes use both signs of the survey axes and permit individually stepped gallery beds. Mount each exact provider only in its authorized profile registration. Preserve the previous Windcut, Lens and Lee-root admissions. Verify the grounded native cave observation, real descent, route exit, loaded section and edited-floor rejection in the canonical runtime. The scoped stock native fixture checks 46 archipelago caves with the original seed 27206 lower source.

## CF-34 · Supported ruins and major landmarks

**Owner** UNI world profiles, Master Builder, Navigation and Adventure. **Status** Requested in the Frontier branch.

Apply CF-14 and CF-29 to the additional 24 native blueprints, including the three-level Whiteglass deck. Register each original support geometry under its exact source version. Bind the selected 36 `frontierMajorLandmarks` to their original structure sources and `observeFrontierMajorLandmark` through the existing map owner. The marker requires the original grounded stance and two separated resident signature cells. Preserve owner scope, prevent edited or nonresident duplicates and verify the original marker after offline restart.

## CF-35 · Additional erosion terrain

**Owner** UNI world profiles, World Ascension, Navigation and Rendering. **Status** Requested in the Frontier branch.

Apply CF-31 to the new twenty deterministic erosion field profiles. Their physical shapes include multiple separated caps, incised relief and arches with native bearing columns. The scoped seed 27206 fixture confirms dry continuous round trips and checks one occupied section per authored island. Preserve the complete original profile identities and geometry. Qualify broader cohort, engine admission and intended visual scenes in the canonical scope.

## CF-36 · Complete original architecture catalog

**Owner** UNI world profiles, Master Builder and Navigation. **Status** Requested in the Frontier branch.

Apply CF-14, CF-29 and CF-34 to the final fifty original blueprints. Existing authority must admit exact source IDs, verify authenticated physical approaches and original signature cells, preserve the v512 render bounds and save format, and explicitly register the appropriate landmarks. The branch authors all 120 blueprints. The seed 27206 fixture covers 119 archipelago layout routes, with separate native and canonical receipts for Needlewatch Relay. Preserve category quotas and the twelve culture families during integration.

## CF-37 · Complete authored island terrain

**Owner** UNI world profiles, World Ascension, Navigation and Rendering. **Status** Requested in the Frontier branch.

Apply CF-31 and CF-35 to the remaining forty sculpted providers. The 102 independent sculpted profiles and eighteen earlier archipelago relief models cover the authored 120 configurations. The native fixture walks each of the 102 exact sculpted sources and checks its upper mesh geometry on seed 27206. Preserve previous layouts, profiles, renderer and saved edits. Admit natural environmental liquids through the existing liquid authority and complete end-to-end stock, cohort and phone qualification.

## CF-38 · Grounded geological formation witnesses

**Owner** UNI world profiles, World Ascension and Navigation. **Status** Requested in the Frontier branch.

Apply CF-31 and CF-37 and bind the sixty exact `frontierGeologicalFormations` to their original landform sources. `observeFrontierFormation` checks the physically authored crest and underside, an original grounded stance and resident unedited evidence. Pass the real native origin and layer ownership. Qualify exact map, persistence and representative-device behavior after admission.

## CF-39 · Twelve combined Frontier habitats

**Owner** UNI world profiles, Gathering, Mob and Artifice. **Status** Requested in the Frontier branch.

Review `openFrontierHabitat` and `findFrontierHabitatPerch` alongside CF-12, CF-16, CF-20 and CF-21. They retain the current forest source identity and choose rooted patch candidates and perches in the exact same island. Groundcover excludes the original harvest patch cells. Perch proposals require current collision, residency, active phase and original support. The twelve native representatives have stock engine grounding witnesses with explicit spawning in the fixture. Admit actual natural populations, normal plant blocks, gathering, renewal and same-profile restore through the existing owners.

## CF-40 · Natural watercourse sites

**Owner** UNI Liquid, World Ascension and Rendering. **Status** Requested in the Frontier branch.

Evaluate the four deterministic `frontierWatercourses` through original world generation and the shared Liquid authority. `observeFrontierSpillway` requires the exact native supporting bed, original clear feed and fall cells, and unedited resident conditions. Preserve dry route axes and historical saves. The specimen fixture uses existing Pack 2 physical water cells and the original interrupted sidecar writer. Natural sources, actual gravity-driven flow, drainage and renderer qualification require the shared authority.
