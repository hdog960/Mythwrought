# Snow Large Watchtower 02 · structural review

The independently applicable patch is **Snow-ec59f7b6d.patch**. Development `ec59f7b6d102c056535bae495ade9d4168d139a5`, frozen Builder `adcdef7351e4c18a0129c50624cad4f7889e828b`, Linux Node 24.22.3. No Gizmo writer changes are bundled. No publication, shell issuance, browser, live install, receipt finalization or site credit.

## Native result

Snow `r3:watchtower:snow:large:2`, version `4cbe55a481e480009f4dc2ed16a4980b249b1f169e1539d886b1a1f7701218e3`, v120 Town 180 [-3,-7], origin [-1954,8,-5039], turn 0. Envelope 51 × 33 × 58. The south opening remains at local [15,2,57], width 2 height 3, world [-1939,10,-4982]. The frozen blueprint hash was checked before and after. All 9,780 original rows are retained. No terrain change, added support voxel, door or window edit is in the patch.

The stock refusal was `Missing world attachment`. The first detached native probe reached native placement in 64.263 s wall. The final patch further limits template eligibility to certified deck members and rejects overlapping saved rows. Applied to another clean detached checkout, the final patch produced a byte-identical native pair in 59.755 s wall (58.352 s reported, including 16.671 s world generation). `snow-final.json` and `final-native.log` are the final measurements. `snow-retry.json` is the earlier matching report used in the independent saved-image checks.

| Exact Snow output | SHA-256 |
|---|---|
| Uncompressed native pair | ebbdf6660a4dc9883cb981843f3f31052daf784aa9b135aee443360c74a5587b |
| Placement v12 | 6601ca528927be25458fcae653205a51f19e0e7b94d313fa9507286909ded8ae |
| Paving v13 | 53c6da7575d7a67a83ca1b6ecccb20a8f291fb73e9081ced90345c14f62b3aa0 |

The public approach reached all eight points in each direction, 88 frames forward and 106 back. The native companion road has five pavers. The native audit reports saveUnchanged true and productionQualified false. A future installed review needs the independent v13 writer correction and normal release packaging, including the new `src/pack5-integration/moonwoven-tower.mjs` dependency and regenerated asset digests. No release surfaces have been changed.

## Support and limits

- The native receiver requires the exact source identity, version, north pose, original per-role bindings and complete local masks. On reload it rediscovers the entire translated physical assembly from the v1 rows and current substrate, without a persisted trust flag. An isolated sandstone-backed tile still requires actual Wind-carved Sandstone.
- First mount all 2,003 full Moonwoven floors on actual builtin stone. The coupled restore mounts Manual14 against this floor projection. The deck requires all 91 intact wall columns, with 1,547 exact full-collision `pack1:002` cells from local Y2 through Y18. Four columns over openings never count as anchors.
- Root the 1,064-cell Y19 deck at those 91 seats. Every remaining tile is added against an already mounted, face-sharing tile in that rooted component. No support is set in air. Failure to reach the entire mask refuses the assembly. This is an in-game structural rule, without any real-world strength calculation. The stacked insets [3,2–4,16] require the actual complete vertical chain to the supported floor.
- The tower is treated as one structure. Individual edits that would split this assembly are refused. The tests exercise base and wall protection, unsupported spans, removed or substituted members, missing insets, blocked single-cell removal, atomic replacement failure and reloading with the same protections. Ordinary sandstone, thin tile and other structure checks remain active.
- The existing opaque instanced path now takes an exact north-facing Moonwoven template for the verified deck. It compares every decoded position, color, UV and material word with the stock triangle stream. No shader, budgets or tile appearance changed. Across eight deck owners the isolated geometry comparison was 22,063,104 dense bytes versus 54,752 template and anchor bytes. The busiest was 4,976,640 versus 8,128. These are deck component charges. No GPU speed or full-scene residency claim.

## Observer handoff

Both Snow images and both previously held Desert images were reopened by the stock native reader with the exact frozen source. The courses matched each stored point. `coordinates.jsonl` records their actual endpoints and stage hashes. Desert was read from the prior detached native pair only. Its earlier report lacks the public approach field, and the coordinate comparison supplies no replacement.

| Measured | Snow | Desert |
|---|---|---|
| Actor chamber | [-1938.5,10,-5034.5] | [-1251.5,12.5,-4177.5] |
| Actor lookout | [-1938.5,28,-5035.5] | [-1251.5,30.5,-4178.5] |
| First player point matching chamber, zero-based | 53 of 115 | 47 of 109 |
| Mounted feet minus authored world Y at both posts | 0 | −0.5 |

Use `src/civilization/original-watchtower-lookout.mjs` and exact ID plus version. Its mounted `course` already contains centered world XYZ. Read `course[0]` and `course.at(-1)` directly for the actor. Player `playerCourse` has a distinct entrance prefix. Center X and Z once with +0.5 and retain the measured feet value. Verify the matching suffix. A fixed half-step correction misses one of these towers by 0.5, beyond the existing 0.18 duty tolerance. Keep grounded state, worker identity, registration, active duty and actual observations mandatory. No source-specific owner launcher failure was supplied to attribute to a particular line. No game test was repeated.

## Independent read-only review

Set KIT to this extracted directory and BUILDER to the frozen Builder checkout. Start in a clean detached checkout at the specified development commit.

```sh
(cd "$KIT" && sha256sum -c SHA256SUMS) || exit 1
test "$(git rev-parse HEAD)" = ec59f7b6d102c056535bae495ade9d4168d139a5 || exit 1
test "$(git -C "$BUILDER" rev-parse HEAD)" = adcdef7351e4c18a0129c50624cad4f7889e828b || exit 1
git apply --check "$KIT/Snow-ec59f7b6d.patch" && git apply "$KIT/Snow-ec59f7b6d.patch" || exit 1
export BUILDER
node --test --test-reporter=spec tests/civ-snow-moonwoven-structure.test.mjs tests/civ-reviewed-moonwoven-floor.test.mjs tests/pack5-exact-brick-roof-plan.test.mjs
node --input-type=module - "$KIT" < "$KIT/verify-owners.mjs"
```

The broader suite passed 60 of 61 with no skips. `tests/pack5-integration-live.test.mjs:332` also fails on clean stock for its unrelated dense fired-brick room. Both raw logs are included. No assertion or limit was loosened. The comparison uses native structure and geometry only. It does not establish an installed visual, Save, or offline result.

Native provenance, already performed with a fresh output path, was `node tools/civilization/audit-original-city-service-terrain.mjs "$BUILDER" "$OUTPUT" 180 mythwrought-world-ascension-v120 -3,-7 --town-module-probe --turn=0 --terrain-reach=96 --capture-public-approach-course r3:watchtower:snow:large:2`.
