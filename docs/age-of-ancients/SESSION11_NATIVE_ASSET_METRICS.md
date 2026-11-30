# Session11 — exact native statue asset and residency qualification

Intake `82c38d618332794c76647982a7dc48697a534563`; actual repository blobs retrieved at that commit, transferred to local Node v22.16.0 and authenticated with git hash-object before execution. Existing catalog source was reused, exact hash reconfirmed. No substitute source, no transformed module wrappers. Four targeted native regressions, no rerun of Session09/10 persistence or UI.

| Source dependency | Git blob |
|---|---|
| src/age-of-ancients/catalog.mjs | 10c4007e7b018187c4ad87457ef390fcbf44feb5 |
| src/age-of-ancients/statue-assets.mjs | 60685feb3efbc6eeabdf15ef180ff8cee2872dd5 |
| src/age-of-ancients/statue-meshes.mjs | f455174444e91807e70c983d3bbf3cb8b6f80 |
| src/age-of-ancients/statue-packed.mjs | 49dcaf2149726b837fc4a4e4c22c9e99ac5d9214 |
| src/age-of-ancients/statue-residency.mjs | 9f33d6ab36f42a50dd6dd448f7762542643700d1 |

| Regression | Git blob | Native result | Previously qualified assertion scope |
|---|---|---|---:|
| tests/age-of-ancients-assets.test.mjs | e40965821b82b5d69311995b30964a8dedb14142 | pass | 120268 |
| tests/age-of-ancients-statue-packed.test.mjs | f9b2b6ababa28822b3341762a03f1fcea8e5e61f | pass | 768059 |
| tests/age-of-ancients-statue-residency.test.mjs | e2f37b7666b2aef9acd0d8bbae2d9fd1738997f5 | pass | 129 |
| tests/age-of-ancients-statue-meshes.test.mjs | 70eef0a615e8cac4d5e7cc51e93c879f562dd4cb | pass | 308896 |

Executed commands:
- `node --test tests/age-of-ancients-assets.test.mjs tests/age-of-ancients-statue-packed.test.mjs tests/age-of-ancients-statue-residency.test.mjs`: TAP 3/3 pass, no failures/skips/cancellations, total 317.807516 ms.
- `node --test tests/age-of-ancients-statue-meshes.test.mjs`: TAP 1/1 pass, no failures/skips/cancellations, total 366.626915 ms.

Four actual native ESM tests, 1,197,352 assertion executions within the already qualified source scopes (counts from retained exact-scope regressions), not new distinct assertions. Native dependency closure consists of five actual source modules and four original regression files. All twenty original statues, 11 procedural texture materials, 176 disjoint collision boxes covering 12,370 microcells, 15,302 exposed faces, 61,208 vertices, 30,604 triangles, 64,024 packed typed bytes, 2,328,720 expanded typed bytes and prior bounded cache policy preserved. This is not native live-player collision/terrain, GPU upload, total heap accounting, PWA/offline, or physical device acceptance. The cache relies on consumers releasing leases and not retaining/mutating buffers; no ownership change or new cache wrapper. No new source changes.

## Actual remaining owner metric interface audit

Read-only exact UNI Session31 ref `9c6c2ffbabaade539c52e1a2bf1b71ca89c5cabb`; seven new actual files retrieved. These are not live authority.

| Source (exact blob) | Observed boundary and implication |
|---|---|
| src/age-of-valor/resources.mjs (42c2a14a8b1792fadf21429a23d0bc43f9aebb4c) | Session-local fixed-point thousandths for stamina/mana; consume uses nonnegative bounded integer cost, sequence and revision; insufficient charge still advances high-water/revision. Mystic and Enduring require owner-authorized cost calculation before consume and rounding/minimum-cost rules; no cost multiplier installed. |
| src/path-of-mastery/experience.mjs (a521f35655e30a7c5f9003e418919ec459933bf0) | Candidate integer XP curve and capped gain; numerical function explicitly has no gameplay award/event identity authority. Scholar needs canonical award eligibility and rounding before one original receipt, not duplicate gain. |
| src/path-of-mastery/gathering-contract.mjs (b254f1d454de7ac7a2a4cc19c3c85d9375826192) | Fixture-only owner witness of natural unedited committed mine/removal; semantic key profile/generation/anchor prevents repeated extraction credit. Harvester/Prospector require authentic acquisition/eligibility and canonical capacity/claim, not fixture XP. |
| src/age-of-harvest/gi2-review.mjs (d0c90e0f052413e61ccb73917a22ad56586c49c5) | Request translation and receipt matching, exact scope and owner evidence, bounded bytes; receipt explicitly reviewOnly and eligibleForXp false. No bonus item/XP or durable owner award. |
| src/age-of-the-hunt/stealth-session.mjs (1dee8c784ad69e2df4f1ae56ba29a345e51cb6af) | Natural resident continuous sensing observations, visibility/hearing/cover/noise and bounded evasion; explicit no AI/detection mutation and review-only nondurable receipt. Shadow cannot be applied to the challenge eligibility predicate or assumed to alter detection distance. |
| src/resonance/devices48/delivery-receipt-v1.mjs (473fb74c66dbe4c6b837c79002a7ec61c40d54f5) | Reconciles candidate grants only with explicit trusted delivery schema and matching seed/tick/source SHA; returns productionBound:false, authoritative:false. Not proof of shrine power and not personal energy cost authority. Artificer cannot alter machine network grants or shrine activation. |
| src/age-of-endurance/exposure.mjs (5da0c4d382d5036b8237604b83e5c68a81a96b37) | Bounded temperature/immersion/cover observation candidate, no breath clock, health mutation or persistence. Oceanborn must use actual breath-duration owner; immersion is not a proxy. |

Seven Session10 owner source reviews remain pinned to their own exact scope. Still need authentic movement-speed and underwater-duration consumption seams; default-branch searches for underwater breath/movementSpeed/sprint stamina returned no results, not proof of absence. No inferred or fabricated interface. UNI Session31 composed restored-roster combat plans do not grant shrine authority. Its recorded generation-key continuity gap is relevant to permanent tombstones and must be resolved through the existing owner before canonical backup/migration, not via another store. WA/Builder responses still no authorization. No new grant for placement, numeric IDs, renderer mount, power, backup or settlement. All eight creator choices remain open. Prior verification run 46347179204 cancelled with focused native skipped; exact intake run 46348130081 observed in progress once, no dispatch/poll/rerun.

Remaining independent qualification: exact native released raycaster/body-sweep and shrine architecture dependency cohort if recoverable; no repeat of these four tests absent changed inputs or real defect. Stop when actual independent work is exhausted; no speculative wrappers or automatic absorption.
