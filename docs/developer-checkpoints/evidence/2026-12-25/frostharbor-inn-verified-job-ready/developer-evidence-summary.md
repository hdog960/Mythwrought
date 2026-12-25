# Frostharbor Three-Pier Aurora Inn: Snow Town innkeeper, job proven at one town

The innkeeper does the real job in the installed game at one ordinary Snow Town. Nothing here is approved, published or written to the catalog.

| | |
|---|---|
| Original | `r1:inn:snow:large:002` |
| Version | `5f39efb676405ffdefa3151ca45dc89b28f81bf72495dee26fcb6341e489bcbf` |
| Placement contract | `f157f0d15bbb4d865e1b139161f33defe7d75d516d055924a724d47932e6496c` |
| Town | `-1828312652 [-2,-9]`, origin `[-1088,10,-6578]`, unturned |
| Desk and rooms | authored front table, 4 guest rooms with one bed each |
| Installed run | passed, 178 s, no page errors |

The run is the same as Snowhaven's: walk in from the road, one whole watched shift, a room rented at the approved 120 coins, an unpaid room refused, the paid bed used once, Settings Save, then a stopped server and a separate offline start that recovered everything. It is the largest inn so far (95 x 84), and the pictures show solid walls and ceilings.

## Two developer checks changed: please review

Neither changes the game. Both only let the stock binder read this original.

1. **Size cap.** The Pack 5 source check stopped at 32,768 cells. This inn has 33,011. The cap is now 65,536, which also covers 26 other in-scope ordinary buildings.
2. **Lantern backing.** The stock rule already lets a lantern hang on a full inside wall, but it could only recognise pack pieces as full. Nine of this inn's ten wall lanterns hang on plain wood. Plain wood and stone now count, only when the authored cell is a whole block and only at the exact position the stock rule derives. Half blocks, crystal and any other position are still refused.

As at Moonmoss, the game's existing inn rule moves lanterns that were drawn mid-floor onto the nearest wall. Here that is ten lanterns. No price, room, door or dimension changed.

## Apply

On `4986c5bfb`, after the Snowhaven patch:

```
git apply snow-town-inns.patch
git apply frostharbor-inn.patch
node BUNDLE/verify-bundle.mjs
```

Shipped change: one row in `original-regional-inns.mjs`. It needs the usual reseal after your release stamp.

This building needs a clear 95 x 84 lot, so start the placement tool from a known clear spot. For the proven site:

```
node tools/civilization/audit-original-city-service-terrain.mjs BUILDER OUT.json -1828312652 mythwrought-world-ascension-v120 -2,-9 r1:inn:snow:large:002 --town-hearth-workplaces=BUNDLE/evidence-source-qualification.json --pave-hearth-workplaces --turn=0 --capture-public-approach-course --terrain-reach=160 --terrain-center=-1041,-6536
```

For a second town, try `27051 2,9` with `--terrain-center=2032,7327`. Its ground passes the stock hill step, but I have not placed the inn there. `2131249359 [9,-4]`, `180 [7,-7]` and `167826651 [10,12]` refused it.

## Checks

- Passed: source qualification, native placement, one installed job, this bundle's verifier and Snowhaven's with both patches applied to a clean checkout, 17 focused tests
- Fails with or without this patch: "existing direct arrival room" in `civ-wayfarer-reception-source.test.mjs`
- Not run: a second town, prefab and site receipts, the MSI, any phone, the catalog writer, the full test suite
