# Session10 — native dependency evidence and owner metric review

## Targeted native evidence

At intake ee0ccaacdb476ec35f7436d5ff27e961b2fa63a1, all exact blobs below were authenticated using git hash-object in a local Node 22.16.0 source cohort. Reused previously authenticated core source, transferred additional exact UI/test bytes. No remote checkout, no substitute reducers, no broad test suite.

| Path | Git blob |
|---|---|
| src/age-of-ancients/catalog.mjs | 10c4007e7b018187c4ad87457ef390fcbf44feb5 |
| src/age-of-ancients/lifecycle.mjs | 9b8c30e6baa6740c95f2f9321430b670f52f06e3 |
| src/age-of-ancients/blessing-policy.mjs | 61b286c9e470c4fdd09f323712bc86917a38723b |
| src/age-of-ancients/portable-state.mjs | bf6566f21a503061444df674fe40c7d41ad5f953 |
| src/age-of-ancients/local-interaction.mjs | b74b372bb4a8290fc8fa569e66f40af2753fae99 |
| tests/age-of-ancients-local-interaction.test.mjs | 225a43f5475fdcdbb640b3bfdaf8e27cf11a1f93 |
| tests/age-of-ancients-local-negative.test.mjs | b194374a67dcb3bb221c29caec8b846529c91e06 |
| tests/age-of-ancients-portable-state.test.mjs | a5e9332d933adba38d4a4d38729be77a39011d7f |

Command: node --test tests/age-of-ancients-local-interaction.test.mjs tests/age-of-ancients-local-negative.test.mjs tests/age-of-ancients-portable-state.test.mjs

TAP: 3 tests, 3 passed, zero failures/skips/cancellations; duration 144.697478 ms. Actual 13 positive/12 negative UI assertions with controlled owner and DOM ports, 587 portable assertions including 190 pair round trips. These are native execution of prior scoped V8 evidence, not new distinct assertions. Native Node ESM dependency closure for these tests only; not browser DOM, live host or actual save store.

## Exact single selection boundary

portable-selection.mjs 95c4d86296ef39e8e68090b70aa225ed2a9c0cac; regression 7a7f6af74913c6c0c37b472d1d8f80e3b9a56b29. Actual original reducers and continuity codec, 583 new scoped transformed V8 assertions: 190 pair sequences (380 individual initial selections), 190 replacements, 13 positive/negative boundary checks. Canonical byte decoder rejects noncanonical raw JSON including repeated keys and ambiguous formatting; deliberately opt-in only for bytes emitted by this codec, not general import or backup policy. Exact selection verifier requires unchanged lifecycle records and exact result of existing select reducer; rejects combined changes, unauthorized removal, skipped revisions, stale/false evidence. Does not establish authentication, a new store, or approval for slot removal/retention. No broad continuity test rerun.

## Read-only owner interface audit

UNI S30 pinned c85809e693db7d30a32beeba2d716cf7d404f9cb, actual sources inspected:

- src/age-of-valor/statistics.mjs 4e27d8a155f242ded59984f08787f5ac13039b2e: projectCombatStats accepts only skill/equipment/temporary/status layers, finite deltas and defined bounds; criticalChance [0,1], mitigation [0,.95]. requestedHealthMax is not authoritative health.max. No ancient layer or generic percent/incoming damage hook; cannot use mitigation as direct incoming damage multiplier without owner review.
- src/age-of-ascension/combat-allocation-preview.mjs b892608239fc7e22af9c4815d98140dcda7ab7f4 and src/path-of-mastery/allocated-combat-review.mjs 94f4961fb554b00d818e3ff293a5c6a8d29e5df4: fixture-only allocation preview; no canonical modifier installation. Warrior/Hunter/Arcanist, Guardian/Gambler, Assassin/Berserker, Vital/Bloodbound/Phoenix require typed event and actual health/resource settlement review, not stat-name substitution.
- src/age-of-artifice/lr/loot.mjs 3cb758c67bb80536f7d3fbc84d929cb2a7b47532: bounded integer weights, deterministic claim-specific draw and capacity/replay checks. Preview is not rarity classification or currency grant; do not rewrite weights or mint bonus rewards without canonical owner rules.
- src/age-of-endurance/actions.mjs b24470c6425a48775e38fcd2c445e94a24d02f2c: planRecovery uses verified health revision, safe rest, noncombat, continuous completed active time and bounded deficit. Not Phoenix effect authorization; stamina/breath seams not established by this file.
- src/age-of-arcana/restoration-review.mjs 30570e8fc538f75f42158261f5055938f5d7e47a: legacy fixed max100 explicitly not suitable for variable max health; no cost/mutation seam. Cannot implement Vital or Phoenix by extending this adapter.
- src/age-of-discovery/economic-progression.mjs e4359c987579f1831d7d45cea2f3b5e4ce444f17: classifyEconomicActivity requires committed verified receipt and excludes trade from acquisition review; no currency or XP grant. Not a Fortune/Scholar proc hook.

Seven actual files inspected. Existing interfaces constrain candidate mapping only. Remaining movement, stamina, breath, mana cost, gathering, XP, detection, personal Resonance and receipt seams require actual owner confirmation. No live route registration or actual effect applied. UNI S30 roster/attack producer does not grant shrine ownership; WA/Builder still no grant. Eight creator decisions unchanged. No shared writes or canonical backup mapping.

## Additional actual native selection test

The exact new portable-selection source blob 95c4d86296ef39e8e68090b70aa225ed2a9c0cac and regression blob 7a7f6af74913c6c0c37b472d1d8f80e3b9a56b29 were transferred and authenticated by git hash-object. Existing catalog, lifecycle, blessing policy, portable-state and continuity blobs as pinned in Session09 and above remained exact. Node 22.16.0 command `node --test tests/age-of-ancients-portable-selection.test.mjs`: TAP 1/1 pass, 0 failed/skipped/cancelled, duration 353.884292 ms. Same 583 assertion scope as transformed V8, not additional distinct assertions. Total session native tests 4/4, 1195 assertion executions within native scopes (612 prior-scope, 583 new). No full repository/live/browser/backup qualification.
