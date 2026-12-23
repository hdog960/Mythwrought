# Two Temperate Town sites for the original Garden-Court Infirmary

Detached v120 placements of `r4:healers-house:temperate:medium:01`, version `95a5f967619ca2426bafbf546e3797b785eb384672bc62efd0841353a2457e9e`, turn 0. Neither is signed, admitted or an installed job proof. The stock planner found both on untouched ground and paved a five-cell road to each. `receiveGardenCourtTown` checks each pair again from its bytes.

| Town | Site | Origin | Pair SHA-256 (uncompressed) |
|---|---|---|---|
| Alderreach | seed `-1777979795`, region `[2,-3]` | `[1995,8,-1908]` | `a5407103a95bb5b5fa3b5019136199a32f8492dccf41d81a5aa78fd89e81f744` |
| Willowford | seed `27051`, region `[4,-3]` | `[3520,9,-1886]` | `4387d9f87c6d560bc53fc1b40bf3bf6b0fb447b5dc443f7c939adccbec2bcd60` |

Placement contract, turn 0: `89127a6285348c0d70551745c31ac2d6c6b0628059b5ac0b4e4af949a8b9c6ed`. The recorded Temperate City at seed `-88` already used it. Source: Builder `adcdef73`, `src/building-pool/roadmap-4b/m2-healing-library.mjs`, blob `fe3bd70477c9dc87ba02c5b2b3430cc69112fee1`.

`typed-inputs.json` holds the exact entry and both site scopes for the owner's receipts. Its null values wait for the installed runs, which `tests/civ-garden-court-treatment-browser.mjs` makes. `verifyReviewedGardenCourt` then demands both Towns.

To rebuild a pair, run this from the repository root. The planner writes the placement and road beside its report. The pair adds their scope in front.

```
node tools/civilization/audit-original-city-service-terrain.mjs BUILDER NEW_REPORT 27051 mythwrought-world-ascension-v120 4,-3 r4:healers-house:temperate:medium:01 --town-institution-probe --turn=0 --terrain-reach=192
```

Earlier Garden-Court proof is historical and belongs to its own signed sites: the v55 Town workday and treatment (v581, v590), the v45 City ward (v886), and the v120 Hazelspan decision of 2026-12-16. None of it stands in for these Towns. Hunter reports that this building's catalog qualification was already under way at 2026-12-20 02:09Z or earlier. This repository holds no record of that first clock, and these sites do not reset it.
