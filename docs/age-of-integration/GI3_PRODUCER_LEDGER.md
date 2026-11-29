# GI3 — producer readiness ledger (source-derived, review only)
Pinned Ascension #536/#537 source 00fbffb7f97cc0b001feb19b39a79f1065fd6cfc; registry blob 3eab3f705ee72a5228143c2d5d4811f1b860a2cd, skill-source-status blob b36ae959cc30ce80e10d79b95e7ffd26aef983ba. Parsed both exact files; checked 24 unique skill IDs, exact set parity, 17 missing and 7 fixture verifiers, zero live. Source owner/status and activity columns below are read from Ascension; coordination and missing proof columns are Gameplay's review, not ownership transfers or permissions. Every row requires actual authorized provenance, correct scope, durable commit/replay where applicable and approved consumer delivery. Do not confuse an observation with a completed skill milestone. All 24 currently unapproved for live delivery in reviewed sources.

| Skill | Source owner | Source-required outcome | Source verifier | Coordination record(s) | Missing functional proof |
| --- | --- | --- | --- | --- | --- |
| pm:attack | COMBAT | Committed player melee damage to natural hostile | fixture | #536/#502 | Actual attributed committed melee health delta and durable outcome. |
| pm:defense | COMBAT | Verified defensive mitigation of a genuine hostile attack | missing | #536/#502 | Genuine hostile attack and applied mitigation receipt. |
| pm:strength | COMBAT | Committed physical heavy-attack outcome | missing | #536/#502 | Actual heavy physical attack outcome and attribution. |
| pm:archery | COMBAT | Committed player projectile damage to natural hostile | fixture | #536/#502 | Actual projectile hit, damage and durable attribution. |
| pm:sorcery | COMBAT | Committed player spell damage to natural hostile | fixture | #536/#502/#541 | Actual spell damage and durable resource/effect settlement. |
| pm:constitution | COMBAT | Verified hostile combat survival or recovery outcome | missing | #536/#539/#502 | Authoritative hostile survival or effective recovery, no idle XP. |
| pm:mining | WORLD EDIT | First extraction of a natural mineral | fixture | #540/#538/#510 | Original GI1 3/3 action fixture; natural mineral provenance, canonical anchor, durable commit and consumer missing. |
| pm:woodcutting | WORLD EDIT | First extraction of a natural tree at canonical anchor | fixture | #540/#510 | Original natural tree anchor, affected footprint, first extraction and commit. |
| pm:fishing | ACTIVITY OWNER | Successfully caught natural aquatic resource | missing | #540/#511 | Actual natural water catch and atomic item settlement. |
| pm:foraging | ACTIVITY OWNER | First valid natural resource collection | missing | #540/#510 | Original natural resource eligibility and committed collection. |
| pm:hunting | MOB / COMBAT | Verified natural quarry harvest, not duplicate defeat XP | missing | #542/#502/#536 | Natural lifetime, player-attributed terminal outcome and harvest commit. |
| pm:excavation | WORLD EDIT | First committed natural relic extraction | missing | #540/#510 | Actual natural relic and first committed extraction. |
| pm:agility | PHYSICS | Verified meaningful traversal outcome, not raw movement ticks | missing | #534/#538 | Released stepPlayer review candidate; meaningful milestone, host provenance and anti-repeat eligibility. |
| pm:survival | ENVIRONMENT | Verified survival challenge outcome | missing | #539 | Authoritative active challenge and committed outcome. |
| pm:exploration | NAVIGATION | First physical observation of generated landmark | fixture | #518/#536 | First actual generated landmark discovery, durable identity. |
| pm:tracking | MOB / NAVIGATION | First meaningful verified trail discovery | missing | #542/#518 | Verified meaningful trail discovery, local source and durable claim. |
| pm:climbing | PHYSICS | Verified supported ascent milestone | missing | #534/#538 | Real ladder staged tests; actual supported ascent milestone and durable anti-repeat. |
| pm:diving | PHYSICS | Verified underwater exploration milestone | missing | #534/#511/#538 | Original Pack2 submerged descent candidate; verified liquid, milestone and repeat protection. |
| pm:resonance | RESONANCE | Committed delivered-power outcome | missing | #532 | Actual committed power delivery with owner receipt. |
| pm:beast-mastery | MOB | First successful natural tame of unique creature lifetime | fixture | #502 | Natural lifetime tame and actual ownership transfer receipt. |
| pm:restoration | COMBAT | Verified effective healing outcome, not overheal | missing | #541/#536/#539 | Actual deficit and applied healing with resource/effect authority. |
| pm:mysticism | ACTIVITY OWNER | Completed meaningful supernatural interaction | missing | #541/#510 | Actual eligible supernatural source and completed study receipt. |
| pm:stealth | MOB / PHYSICS | Verified undetected hostile encounter outcome | missing | #542/#502/#534 | Actual hostile detection transition and player attribution. |
| pm:attunement | ACTIVITY OWNER | Verified meaningful magical affinity outcome | missing | #541 | #541 approved source and committed affinity transition, durable recovery. |

## Existing interface incompatibilities
GI1 mining observation carries world/profile/source/revision/sequence/attempt, target, previous and footprint count; PM gathering-contract b254f1d454de7ac7a2a4cc19c3c85d9375826192 requires natural-unedited provenance, generation, canonical anchor, exact removed cell set, actual transaction and save verification. GI1 cannot satisfy those by translation alone. Do not invent values.
GI4 movement observations carry actor/scope and bounded before/after displacement; PM agility/climbing/diving explicitly require meaningful traversal/ascent/underwater milestones rather than per-frame ticks. Existing host source and qualification do not establish live milestone identity, repeat policy or durable receipt. No mapping from raw movement to XP.
PM durable-ledger 7290610e86b21080e8cd37b15e53bbf285888ed4 is fixture-only and requires actual atomic durable compareExchange; no localStorage read+set substitution. Original world journal and Creative selection do not provide approved RPG transaction authority.
## Owner decision
Current #538 #536 #521 #503 records have no response authorizing the host, atomic transaction or consumer port. Wildlife source evidence 7248536956 is not authoritative terminal attribution or durability. Independent producers may keep progressing; no all-five gate. If there is no existing accountable inventory/save transaction owner, creator must narrowly assign this single responsibility, with host and consumer owner boundaries retained. No new keys, save engine, XP policy or shared writes by this ledger.
