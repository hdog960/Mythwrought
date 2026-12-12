# Alpha 1.0 parallel development

The creator assigned a temporary three-developer program on December 11, 2026 Central. UNI / World Ascension / Aetherwilds owns the only canonical write lease, shared gameplay authorities, integration, release qualification and authorized deployment. The satellite developers own their named branches and submit scoped integrations through [draft PR #564](https://github.com/hdog960/Mythwrought/pull/564). Each developer works in a separate checkout. The latest published records govern ownership.

## Authenticated starting point

- v525 implementation `885d3472f1d9fa23b37b206bd0c339e86d1c61b8` · Published checkpoint `d3b1a7d32885e4b9a9f0ddc2cfaf049ec815cd12`. The former consolidated Personal session confirmed its pause after that checkpoint. [Checkpoint](https://github.com/hdog960/Mythwrought/blob/d3b1a7d32885e4b9a9f0ddc2cfaf049ec815cd12/docs/developer-checkpoints/world-ascension.json)
- The creator authorized recovery of that exact head. Recovery commit `05b41f31e35c6b9ac0c1d99d7279e25e1fde9a03` records sequence 881 for `personal-20261211-alpha-uni-lead-01`. The [live owner record](../active-development.json) and [World Ascension checkpoint](../world-ascension.json) carry subsequent updates.
- The private v512 renderer has creator acceptance. The integrated iPhone Home Screen and exact-head production authorization remain release gates. [Device record](../FLOATING_FIX_IPHONE_ACCEPTANCE.md)

## Ownership and status

| Developer | Exclusive scope | Branch | Latest authenticated checkpoint | Integration and terminal status | Freeze SHA |
| --- | --- | --- | --- | --- | --- |
| UNI / World Ascension / Aetherwilds | Original UNI workstreams, native terrain and shared generation, Aetherwilds, canonical settlement and player state, inventory and rewards, MOB and animal husbandry, shared Adventure and Religion authorities, shared runtime and final integration | `dev/business/mythwrought-alpha-civilization-20261203` | v526 implementation and qualification status in the [live checkpoint](../world-ascension.json) | Active canonical writer. Review the integration receipts below for landed work. | — |
| Celestial Frontier | Veilreach expansion content, geography, routes, species, encounters, quests and scoped qualification. Requests changes to shared owners through the register. | `dev/personal/alpha-celestial-frontier` | `a467ecf6cb65b80655061a9076fec389d9880800`. CF-01 through CF-03 are tracked below. | Active. Terminal handoff and freeze remain open. | — |
| Civilization | CIV roadmaps, reviewed Builder intake, settlement composition, roads, citizen behavior, economy, services, and institutions. Requests changes to shared owners through the register. | `dev/personal/alpha-civilization` | `8ad37e2f2314d6d46b19a06bc8043df5721151f7`. Focused implementation source `b2dddfda4c881b24e84f8f5500459ddcfb2975d7`. | Active. Procedural activation depends on CIV1 approval. Terminal handoff and freeze remain open. | — |

## Shared dependencies and integration receipts

| Dependency | Lead responsibility | Request and status at intake |
| --- | --- | --- |
| Frontier approaches across more seeds | Own qualification of the common native Underworld-to-dungeon cohort and creation profile. Coordinate aerial sites and traversal with Celestial Frontier. Preserve existing v53–v55 saves. | CF-01 received. The v4 surveyed provider is mounted in the new v56 development profile. World generation uses the original lower terrain and rejects conflicts with the existing Peaks tiles. The private v5 Windcut Hollow contribution stays on the review queue. [CF-01 request](https://github.com/hdog960/Mythwrought/blob/6a75b1e588ec3ccc980a844269e2469deb692e28/docs/developer-checkpoints/parallel/celestial-frontier/DEPENDENCIES.md) |
| CIV-UNI-1 and CIV-UNI-2 | Preserve the world owner and stock placement-and-paving recovery. Expose verified paired receipts through Navigation, MOB, Adventure, commerce and Religion. | Requests authenticated. Ordinary activation awaits a production-admitted CIV1 catalog. [Civilization requests](https://github.com/hdog960/Mythwrought/blob/8ad37e2f2314d6d46b19a06bc8043df5721151f7/docs/developer-checkpoints/parallel/civilization/DEPENDENCIES.md) |
| CIV-UNI-3 | Broaden the v55 cohort against the original native Underworld and dungeon guards. | Native v55 admitted seed `-757` with connection `[-283,-180,103]` and socket `[-239,-180,103]`. The ten-seed cohort remains open. [Native screen](../evidence/2026-12-11/v526-v55-additional-seed-screen.jsonl) |
| CF-02 and CF-03 | Own map and quest observations, native upper MOB residency, Gathering and canonical receipts. | Requests authenticated. Windcut Hollow passed the satellite's native cave route at its exact commit. Map, flora, wildlife, and quest integration remain open. [Frontier requests](https://github.com/hdog960/Mythwrought/blob/a467ecf6cb65b80655061a9076fec389d9880800/docs/developer-checkpoints/parallel/celestial-frontier/DEPENDENCIES.md) |

## Integration receipts

- Celestial Frontier source `6a75b1e588ec3ccc980a844269e2469deb692e28` was accepted for its scoped surveyed upper provider, fixture, and satellite status documents. Canonical cherry-pick `255458443e1d242d53d5d500aa722c8b74d6c768` preserves the source SHA. The v56 mount retains the native dungeon planner, original Pack 2 water and navigation. The original Artifice receipt owner uses the exact save profile. [Mount](https://github.com/hdog960/Mythwrought/commit/b86e526362e615846c71e741fba175676d47aa90) · [Harvest authority](https://github.com/hdog960/Mythwrought/commit/22b2d2008bf6acabd935b63feb5ed4d7e24db46f) [Source commit](https://github.com/hdog960/Mythwrought/commit/6a75b1e588ec3ccc980a844269e2469deb692e28) · [Canonical cherry-pick](https://github.com/hdog960/Mythwrought/commit/255458443e1d242d53d5d500aa722c8b74d6c768)
- Windcut Hollow source `b047197df057a33638982b5134b74cea58fa41ac` has its own upper source identity. It remains queued for a compatible profile and focused qualification. [Satellite checkpoint](https://github.com/hdog960/Mythwrought/blob/b047197df057a33638982b5134b74cea58fa41ac/docs/developer-checkpoints/parallel/celestial-frontier/CHECKPOINT.md)

Record each request with its exact source commit, affected authority and expected behavior. Record each integrated increment with its source commit, canonical landing commit, reviewed paths, verification and remaining work. Verify satellite checkpoint refs again at meaningful boundaries. Both terminal handoffs must state COMPLETE or DEPENDENCY BLOCKED, include exact frozen heads and remaining-work ledgers, and explicitly relinquish writes before reconsolidation.

Preserve the full inherited scope and release rules. [Unified Alpha](../../civilization/UNIFIED_ALPHA_ROADMAP.md) · [Civilization](../../civilization/CIV_ROADMAP.md) · [Celestial Frontier](../../civilization/VEILREACH_ROADMAP.md) · [Continuity](../../CROSS_CODEX_CONTINUITY.md)
