# Celestial Frontier dependencies

## CF-01 · Register the surveyed upper provider in a fresh world profile

**Owner** UNI. **Status** Requested in the Frontier branch. **Source** `src/veilreach-expansion/surveyed-source.mjs`.

- Reserve a fresh world-generator identity in `src/environment-ground.mjs`. Keep v53, v54 and v55 routed to their existing profiles, regardless of save age. Keep current public profile selection in place until the coordinated admission.
- In `src/manual-biomes/profile-world.mjs`, compose the lower natural source and original V2 upper terrain before selecting Frontier sites. Call `openSurveyedCelestialFrontierSource(seed, natural)` with a read-only, edit-free terrain view that supplies `get` and canonical `getPack2State`. Preserve existing generated dungeon/Underworld authorities, authored terrain handling and Peaks sky-clearance requirements. Keep the resulting upper provider and route sites stable for the lifetime of the world.
- Reuse the existing `celestialFrontierGate` / `celestialFrontierRavine` getters, ordinary Jump, exploration-map observations, Artifice receipts and terrain-save projection. If landings or source dependencies change, requalify; do not alias the old source identities to a new layout. The route-only increment uses upper identity v4. The cave increment uses v5 with the explicit `windcutHollow` option. The existing Gleamstep harvest module and Advanced inventory UI currently check v55 directly and require a scoped extension for the new profile.
- In the shared launch and PWA paths, add the one new module and its import closure to the normal cache inventory for the eventual qualified candidate. Follow #492 for the final normal world flow. A development candidate may use the existing internal profile selector.
- Run `node --test tests/veilreach-expansion-*.test.mjs`. In the mounted candidate, create 27070, 27193 and 27206 using the ordinary seed input. Measure route generation cost and native owner limits. Replay at least Windcut and both Gleamstep directions with stock Survival movement and touch controls. Verify grounded map markers, offline cold reopen and original dungeon sockets for the cohort. Reopen existing v53, v54 and v55 slots and compare their original route coordinates and edit bytes.

## Further admissions

| Scope | Owning interfaces and expected handoff |
| --- | --- |
| Natural plants and materials | UNI, Gathering and Artifice coordinate symbolic resource IDs, tool requirements and canonical harvest/craft receipts. Use the qualified Gleamstep rush receipt lifecycle as the existing integration pattern. |
| Wildlife and encounters | UNI authorizes creature catalog, habitat spawning, locomotion, damage, death/loot and persistence. Frontier supplies species, appearance, habitat and encounter behavior descriptions. |
| Dungeons and adventure | UNI authorizes dungeon mounting and the existing room/progression, quest journal, reward and save contracts. Frontier supplies layout, ownership boundaries, authenticated event inputs and testable reward proposals. |
| Runtime and acceptance | UNI owns normal world admission, browser/PWA packaging and the final candidate. Creator assistance is needed for the physical target-iPhone gate. |
