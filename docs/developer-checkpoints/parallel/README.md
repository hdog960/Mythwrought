# Alpha 1.0 parallel development

The creator assigned a temporary three-developer program on December 11, 2026 Central. UNI / World Ascension / Aetherwilds owns the only canonical write lease, shared gameplay authorities, integration, release qualification and authorized deployment. The satellite developers own their named branches and submit scoped integrations through [draft PR #564](https://github.com/hdog960/Mythwrought/pull/564). Each developer works in a separate checkout. The latest published records govern ownership.

## Authenticated starting point

- v525 implementation `885d3472f1d9fa23b37b206bd0c339e86d1c61b8` · Published checkpoint `d3b1a7d32885e4b9a9f0ddc2cfaf049ec815cd12`. The former consolidated Personal session confirmed its pause after that checkpoint. [Checkpoint](https://github.com/hdog960/Mythwrought/blob/d3b1a7d32885e4b9a9f0ddc2cfaf049ec815cd12/docs/developer-checkpoints/world-ascension.json)
- The creator authorized recovery of that exact head. Recovery commit `05b41f31e35c6b9ac0c1d99d7279e25e1fde9a03` records sequence 881 for `personal-20261211-alpha-uni-lead-01`. The [live owner record](../active-development.json) and [World Ascension checkpoint](../world-ascension.json) carry subsequent updates.
- The private v512 renderer has creator acceptance. The integrated iPhone Home Screen and exact-head production authorization remain release gates. [Device record](../FLOATING_FIX_IPHONE_ACCEPTANCE.md)

## Ownership and status

| Developer | Exclusive scope | Branch | Latest authenticated checkpoint | Integration and terminal status | Freeze SHA |
| --- | --- | --- | --- | --- | --- |
| UNI / World Ascension / Aetherwilds | Original UNI workstreams, native terrain and shared generation, Aetherwilds, canonical settlement and player state, inventory and rewards, MOB and animal husbandry, shared Adventure and Religion authorities, shared runtime and final integration | `dev/business/mythwrought-alpha-civilization-20261203` | v525 and recovery sequence 881 | Active canonical writer. Review the integration receipts below for landed work. | — |
| Celestial Frontier | Veilreach expansion content, geography, routes, species, encounters, quests and scoped qualification. Requests changes to shared owners through the register. | `dev/personal/alpha-celestial-frontier` | `b047197df057a33638982b5134b74cea58fa41ac`. Its first increment and CF-01 are tracked below. | Active. Terminal handoff and freeze remain open. | — |
| Civilization | CIV roadmaps, reviewed Builder intake, settlement composition, roads, citizen behavior, economy, services, and institutions. Requests changes to shared owners through the register. | `dev/personal/alpha-civilization` | Awaiting first published checkpoint under `parallel/civilization/`. The assigned ref was absent at intake. | Awaiting first increment and terminal handoff. | — |

## Shared dependencies and integration receipts

| Dependency | Lead responsibility | Request and status at intake |
| --- | --- | --- |
| Frontier approaches across more seeds | Own qualification of the common native Underworld-to-dungeon cohort and creation profile. Coordinate aerial sites and traversal with Celestial Frontier. Preserve existing v53–v55 saves. | CF-01 received. The v4 surveyed provider is mounted in the new v56 development profile. World generation uses the original lower terrain and rejects conflicts with the existing Peaks tiles. The private v5 Windcut Hollow contribution stays on the review queue. [CF-01 request](https://github.com/hdog960/Mythwrought/blob/6a75b1e588ec3ccc980a844269e2469deb692e28/docs/developer-checkpoints/parallel/celestial-frontier/DEPENDENCIES.md) |
| Civilization gameplay and world interfaces | Own shared region and persistence contracts and canonical Adventure, inventory, commerce, combat and Religion interfaces. Review settlement changes against their original receiving scopes. | No satellite request published. [Continuation register](../../civilization/CONTINUATION.md) |

## Integration receipts

- Celestial Frontier source `6a75b1e588ec3ccc980a844269e2469deb692e28` was accepted for its scoped surveyed upper provider, fixture, and satellite status documents. Canonical cherry-pick `255458443e1d242d53d5d500aa722c8b74d6c768` preserves the source SHA. The receiving v56 profile keeps the native dungeon planner, original Pack 2 water and the existing updraft and Artifice authorities. [Source commit](https://github.com/hdog960/Mythwrought/commit/6a75b1e588ec3ccc980a844269e2469deb692e28) · [Canonical cherry-pick](https://github.com/hdog960/Mythwrought/commit/255458443e1d242d53d5d500aa722c8b74d6c768)
- Windcut Hollow source `b047197df057a33638982b5134b74cea58fa41ac` has its own upper source identity. It remains queued for a compatible profile and focused qualification. [Satellite checkpoint](https://github.com/hdog960/Mythwrought/blob/b047197df057a33638982b5134b74cea58fa41ac/docs/developer-checkpoints/parallel/celestial-frontier/CHECKPOINT.md)

Record each request with its exact source commit, affected authority and expected behavior. Record each integrated increment with its source commit, canonical landing commit, reviewed paths, verification and remaining work. Verify satellite checkpoint refs again at meaningful boundaries. Both terminal handoffs must state COMPLETE or DEPENDENCY BLOCKED, include exact frozen heads and remaining-work ledgers, and explicitly relinquish writes before reconsolidation.

Preserve the full inherited scope and release rules. [Unified Alpha](../../civilization/UNIFIED_ALPHA_ROADMAP.md) · [Civilization](../../civilization/CIV_ROADMAP.md) · [Celestial Frontier](../../civilization/VEILREACH_ROADMAP.md) · [Continuity](../../CROSS_CODEX_CONTINUITY.md)
