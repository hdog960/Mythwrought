# Alpha 1.0 parallel development

The creator assigned a temporary three-developer program on December 11, 2026 Central. UNI / World Ascension / Aetherwilds owns the only canonical write lease, shared gameplay authorities, integration, release qualification and authorized deployment. The satellite developers own their named branches and submit scoped integrations through [draft PR #564](https://github.com/hdog960/Mythwrought/pull/564). Each developer works in a separate checkout. The latest published records govern ownership.

## Authenticated starting point

- v525 implementation `885d3472f1d9fa23b37b206bd0c339e86d1c61b8` · Published checkpoint `d3b1a7d32885e4b9a9f0ddc2cfaf049ec815cd12`. The former consolidated Personal session confirmed its pause after that checkpoint. [Checkpoint](https://github.com/hdog960/Mythwrought/blob/d3b1a7d32885e4b9a9f0ddc2cfaf049ec815cd12/docs/developer-checkpoints/world-ascension.json)
- The creator authorized recovery of that exact head. Recovery commit `05b41f31e35c6b9ac0c1d99d7279e25e1fde9a03` records sequence 881 for `personal-20261211-alpha-uni-lead-01`. The [live owner record](../active-development.json) and [World Ascension checkpoint](../world-ascension.json) carry subsequent updates.
- The private v512 renderer has creator acceptance. The integrated iPhone Home Screen and exact-head production authorization remain release gates. [Device record](../FLOATING_FIX_IPHONE_ACCEPTANCE.md)

## Ownership and status

| Developer | Exclusive scope | Branch | Latest authenticated checkpoint | Integration and terminal status | Freeze SHA |
| --- | --- | --- | --- | --- | --- |
| UNI / World Ascension / Aetherwilds | Original UNI workstreams, native terrain and shared generation, Aetherwilds, canonical settlement and player state, inventory and rewards, MOB and animal husbandry, shared Adventure and Religion authorities, shared runtime and final integration | `dev/business/mythwrought-alpha-civilization-20261203` | v525 and recovery sequence 881 | Active canonical writer. No satellite increments received at intake. | — |
| Celestial Frontier | Veilreach expansion content, geography, routes, species, encounters, quests and scoped qualification. Requests changes to shared owners through the register. | `dev/personal/alpha-celestial-frontier` | Awaiting first published checkpoint under `parallel/celestial-frontier/`. The assigned ref was absent at intake. | Awaiting first increment and terminal handoff. | — |
| Civilization | CIV roadmaps, reviewed Builder intake, settlement composition, roads, citizen behavior, economy, services, and institutions. Requests changes to shared owners through the register. | `dev/personal/alpha-civilization` | Awaiting first published checkpoint under `parallel/civilization/`. The assigned ref was absent at intake. | Awaiting first increment and terminal handoff. | — |

## Shared dependencies and integration receipts

| Dependency | Lead responsibility | Request and status at intake |
| --- | --- | --- |
| Frontier approaches across more seeds | Own qualification of the common native Underworld-to-dungeon cohort and creation profile. Coordinate aerial sites and traversal with Celestial Frontier. Preserve existing v53–v55 saves. | Inherited handoff identifies the limited approach cohort. No satellite request published. [Native screen](../evidence/2026-12-11/v525-frontier-approach-screen.jsonl) |
| Civilization gameplay and world interfaces | Own shared region and persistence contracts and canonical Adventure, inventory, commerce, combat and Religion interfaces. Review settlement changes against their original receiving scopes. | No satellite request published. [Continuation register](../../civilization/CONTINUATION.md) |

Record each request with its exact source commit, affected authority and expected behavior. Record each integrated increment with its source commit, canonical landing commit, reviewed paths, verification and remaining work. Verify satellite checkpoint refs again at meaningful boundaries. Both terminal handoffs must state COMPLETE or DEPENDENCY BLOCKED, include exact frozen heads and remaining-work ledgers, and explicitly relinquish writes before reconsolidation.

Preserve the full inherited scope and release rules. [Unified Alpha](../../civilization/UNIFIED_ALPHA_ROADMAP.md) · [Civilization](../../civilization/CIV_ROADMAP.md) · [Celestial Frontier](../../civilization/VEILREACH_ROADMAP.md) · [Continuity](../../CROSS_CODEX_CONTINUITY.md)
