# Snowhaven Driftcourt Inn: Snow Town innkeeper, job proven at one town

The innkeeper does the real job in the installed game at one ordinary Snow Town. Nothing here is approved, published or written to the catalog.

| | |
|---|---|
| Original | `r1:inn:snow:large:003` |
| Version | `6fe9b5b76699ef6a99d51f480d2fb9cebc0235ed5e42049102b55f0bfa79be19` |
| Placement contract | `4a776a1be309ab0c897b95cb54c0eb43d75f417e8c6b9afcd5c763ca46608b9a` |
| Town | `27051 [2,9]`, origin `[1927,8,7251]`, quarter-turn 3 |
| Desk and rooms | authored front desk, 3 guest rooms with one bed each |
| Installed run | passed, 94 s, no page errors |

The run: walk in from the paved road, watch one whole shift, rent a room at the approved 120 coins, be refused in an unpaid room, use the paid bed once, normal Settings Save, then a stopped server and a separate offline start that recovered the innkeeper, payment and used stay.

## What is new, and reusable

1. **Snow Towns open an inn.** Any registered Snow inn whose row says `settlement: 'town'` now opens there. Baths, lookouts and the forge still attach afterwards.
2. **Quarter-turned inns.** The placement tool, candidate preparer, installed runner and stock verifier now use the game's own turning rule. Unturned inns read the same cells as before.
3. **Door record.** The stock binder refused Snowhaven with `missing-pinned-door-producer`. It now accepts the game's standard doors only when they reproduce the frozen door record exactly. Three uncataloged taverns were stopped by the same message and now pass that check: Clovercask, Hearthspruce and Ochrebowl. I did nothing else with them.

No price, room, door or dimension changed.

## Apply

On `4986c5bfb`:

```
git apply snow-town-inns.patch
node BUNDLE/verify-bundle.mjs
```

Shipped files: `ordinary-desert-village.mjs`, `regional-town-services.mjs`, and one row in `original-regional-inns.mjs`. They need the usual reseal after your release stamp. The rest is developer tools and tests.

To place it at a second Snow Town:

```
node tools/civilization/audit-original-city-service-terrain.mjs BUILDER OUT.json SEED mythwrought-world-ascension-v120 X,Z r1:inn:snow:large:003 --town-hearth-workplaces=BUNDLE/evidence-source-qualification.json --pave-hearth-workplaces --turn=3 --capture-public-approach-course --terrain-reach=96
```

`2131249359 [9,-4]` refused it, so skip that town.

## Checks

- Passed: source qualification, native placement, one installed job run from exactly this patch, this bundle's verifier, 12 focused tests, and the verifiers of my three earlier inn bundles
- Fails with or without this patch: the second test in `reviewed-pinned-regional-repair-doors.test.mjs`
- Not run: a second town, prefab and site receipts, the MSI, any phone, the catalog writer, the full test suite
