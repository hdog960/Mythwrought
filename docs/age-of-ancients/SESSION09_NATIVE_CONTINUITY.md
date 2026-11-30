# Session09 native continuity and changed UI evidence

Native Node v22.16.0, targeted single regression file, exact committed source cohort at 83f43aed8435d4292941d4a1ecec136aa9d264b0. Transcribed GitHub source locally and authenticated all six files with git hash-object before execution. Initial catalog transcription mismatch was corrected; no execution counted on mismatched bytes.

| File | Authenticated Git blob |
|---|---|
| src/age-of-ancients/catalog.mjs | 10c4007e7b018187c4ad87457ef390fcbf44feb5 |
| src/age-of-ancients/lifecycle.mjs | 9b8c30e6baa6740c95f2f9321430b670f52f06e3 |
| src/age-of-ancients/blessing-policy.mjs | 61b286c9e470c4fdd09f323712bc86917a38723b |
| src/age-of-ancients/portable-state.mjs | bf6566f21a503061444df674fe40c7d41ad5f953 |
| src/age-of-ancients/portable-continuity.mjs | d23aaee418af7c5803841393db1d9ef15e6a7c1c |
| tests/age-of-ancients-portable-continuity.test.mjs | 22b8e31bbd12cd207e4f01609ee74719dbbc446a |

Command: `node --test tests/age-of-ancients-portable-continuity.test.mjs`. TAP result: 1 test, 1 pass, 0 failures/skipped/cancelled; duration 89.470479 ms. Actual five-module ESM closure, 373 assertions inside the test: 208 absolute flag/revision cases (46 accepted,162 denied),164 adjacent transitions,1 bounded large-revision check. The same focused regression was executed precommit in transformed V8; native result is independent runtime qualification of that scope, not 373 additional distinct checks. No full repository, browser, durable storage, or canonical backup gate claim.

Changed UI predecessor scope: actual pinned local-interaction.mjs b74b372bb4a8290fc8fa569e66f40af2753fae99 and original regression 225a43f5475fdcdbb640b3bfdaf8e27cf11a1f93 with original catalog/lifecycle/blessing-policy above, transformed V8 only, 13/13 assertions,2 controlled owner intents. This requalifies prior affected positive path; previous 12 negative checks remain pinned to same changed UI blob. No actual canonical authority, DOM browser, or native UI qualification.

No shared backup field allocation, terrain eligibility, new storage, save migration, or effective blessing policy. All eight creator decisions stay open. UNI S29 roster adoption and restoration are not a shrine grant. No duplicated broad CI.
