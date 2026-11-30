# AS4/AS6/AS7 — proposed canonical settlement handoff (Session04)
Owner review requested by UNI #553 response #560/7265994403. Not an approved mount, numeric tuning, persistent schema, or new transaction authority.

## Exact existing reducers
- `src/age-of-ancients/lifecycle.mjs` blob 9b8c30e6baa6740c95f2f9321430b670f52f06e3; `knownLifecycle` and `blessingPolicy` in `blessing-policy.mjs` blob 61b286c9e470c4fdd09f323712bc86917a38723b. 44 lifecycle and 1196 known-type/selection scoped assertions, 190 distinct pair selections. These are pure reducers, not authority.
- UNI exact 3c9bffc0c8916cc13464a5a0290327b3405b0633: guarded host eae18b8175bc2b5970a3b01aa009542b76a0e82d; exclusive world writer 38df46b5d3b0fc7a911e98878d335b084b60a63e; GI2 06420067f22e3ef6ed596c222486e39d08137737. Existing GI2 request keys actorId, source, sourceRevision, attemptId, expectedRevision, evidence; plan returns claim, outcome, state. Owner validates aggregate and guards commit, handles attempt replay and semantic duplicate claim. No separate store or receipt generator proposed.
- Proposed route strings (NOT registered): ancients:discover, ancients:connection, ancients:destroy, ancients:select. Decline is a local no-change UI action; no GI2 mutation. Owner should choose approved route names and schema before registration.
- Map owner world/profile/generation scope to stable worldKey and exact natural site identity, not arbitrary seed-only label; require natural generated statue type and coordinate, current effective statue identity, resident source revision and physical reach, actor and survival eligibility. Connection must prove genuine canonical network power at exact statue, current generation and topology revision; destruction must originate from canonical removal outcome and natural source identity. Never interpret a supplied boolean as evidence.
- GI2 route plan must read authoritative current aggregate and evidence, validate exact actor/scope/generation/source revisions, derive current shrine and slot revisions, invoke the appropriate pure reducer, and fail closed on invalid result. Atomically commit only owner-approved state changes and exact receipt; no fabricated inventory, XP, currency, effects, world mutation or data keys. Proposed semantic claim tied to exact site, action and previous revision (and profile/actor for selection) within owner token length and uniqueness contract; owner chooses canonical encoding. Replay via existing GI2, never grant twice. Destruction tombstone required to suppress future natural regeneration after save and chunk reload. Cross-store world edit durability remains unresolved, no simulated two-store atomicity.
- Record equipped blessing origin and two slots separately from physical lifecycle. No automatic removal or persistence decision after loss of power/destruction until creator decides; prevent new acquisitions from destroyed/unpowered sites. Restore must reject malformed/duplicate IDs and wrong scope; owner determines migration, bounded history and backup rules.

## Bounded modifier mapping for review only
All amounts are original provisional catalog definitions, NOT final approved values. Compute from current distinct two-slot set instead of repeatedly adding on load. No grant or actual multiplier emitted by this proposal. Owner effects must be applied at authoritative event settlement, not UI or independent counter. No unsupported generic damage/loot hook.
| Blessing | Proposed authoritative owner seam |
|---|---|
| Warrior, Hunter, Arcanist | Ascension typed physical/ranged/magical damage before final settlement; disjoint eligibility |
| Guardian, Gambler penalty | Ascension incoming damage before final authoritative health result; explicit combined cap pending |
| Assassin, Berserker | Ascension critical chance and pre-hit health fraction; exact threshold and clamp pending |
| Bloodbound | Actual eligible damage dealt, one leech grant per receipt, no recursive healing; other-healing reduction in health owner |
| Vital, Phoenix | canonical health maximum and verified out-of-combat recovery; Phoenix magnitude unresolved |
| Enduring, Oceanborn | Survival stamina cost and underwater breathing duration |
| Wanderer | Physics/movement owner speed while eligible; no changes to flight or noclip |
| Mystic | canonical mana consumption |
| Scholar | canonical eligible skill XP settlement, nonrecursive |
| Harvester, Prospector | Gathering verified resource/ore acquisition; single bounded bonus roll per qualifying original event, no placed-source farming |
| Shadow | Wildlife/MOB authoritative detection range |
| Artificer | Resonance personal energy consumption, not global machine network production |
| Gambler benefit, Fortune | canonical loot rarity weighting and currency reward eligibility, bounded one-time roll per original receipt |

Open decisions: exact percentages, rarity, occurrence limit, machinery tiers/cost, active blessing power/destruction policy, modifier stacking limits. Distinct religion legacy-shrine:<seed>:<cx>:<cz> and covenant metrics remain separate. No live route mount, receipt production, storage or global ID allocation. UNI retains canonical settlement ownership.
