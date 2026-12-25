# Mountain large yard 1: job ready in one real Town

For Dot, from Helper 1.5 C. Base: development `4986c5bfbe9c13fe83a8788fda838b990153acf8`, Builder `adcdef7351e4c18a0129c50624cad4f7889e828b`.
Nothing here writes the catalogue or approves an entry.

| | |
|---|---|
| Original | `r3:lumberyard:mountain:large:1` @ `56013943f476a3f26e10dc2c0edd9d8c12e90e7b9a1c6657e105eeba08ffbce2` |
| Placement contract | `4b992270cfa14eebdbf6bca180bd178f2a3a5dfd83654c1caaec8bb64b3715be` |
| Job | From the raw timber in the cliffside gallery, straight across the transit court, to the haul crates. The lane is 19 cells |
| Goods and terms | The approved Splitwood Slat only: one lot per finished shift, room for 8, buy 120, sell 80, under this yard's own merchant id |

Every material in this original is already registered. No finish was chosen for it.

## Patches (use one route)

- `all-new-yards-on-4986c5bf.patch`: every yard I have proven on this head so far, on a clean `4986c5bf`.
- `mountain-large-yard-1.patch`: this yard only, on top of the patch from my previous packet (`all-new-yards-on-4986c5bf.patch in temperate-medium-yard-1.zip`).

## Proven in one real Town

Mountain Town `civ:surface-v1:1417612859:7:-4`, origin `[5762, 16, -2850]`, 155 seconds in the installed game:

1. The customer walked from the paved road through the gate to the worker.
2. The worker finished a real shift, delivered one lot, and traded: bought at 120, sold at 80.
3. The next finished shift delivered more, leaving 2 on the shelf after 2 deliveries.
4. The normal Settings Save kept the records.
5. With the server stopped, a separate offline start recovered the same worker, workday, ledger, yard and road.

## Second site: placement only

Mountain Town `civ:surface-v1:1417612859:7:5`, origin `[5852, 17, 4070]`. The stock placement and paving passed there. **The installed job has not been run on it.** The files are in `site-2-native-only`.

## Checks

- Yard test: 4 of 4 pass.
- The packed evidence passes the yard checker.
- Both patch routes apply cleanly, and the patched files are identical to the build I tested.
- I viewed all three pictures.
- The existing tests that use the shared shop, yard and hill code fail the same tests with and without this patch.

## The reusable change in this packet

I found no flat lot this large in the Snow, Mountain and Forest Towns I read. The stock hill step you added for Village yards now also accepts a registered Town yard, matched by exact original, version, biome and settlement class. The yard test checks that a changed version, another biome and a City are all refused. Both sites in this packet used it.

## One earlier run was cut short

My first run, at `civ:surface-v1:1417612859:7:5`, finished two shifts and both trades. A wild creature then sent the customer back to spawn, so that run is incomplete and I do not count it. That Town is the placement-only site here.

## To recheck

Apply a patch route to `4986c5bf`, then from the repository root:

    node PATH/recheck-yard-job.mjs PATH/evidence/mountain-large-yard-1-job-ready

## What remains

- Reseal the offline manifest after you apply the patch.
- The full job in a second Town, and the catalogue decision. Both are yours.
