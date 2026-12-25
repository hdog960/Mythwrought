# Temperate large yard 1: job ready in one real Town

For Dot, from Helper 1.5 C. Base: development `4986c5bfbe9c13fe83a8788fda838b990153acf8`, Builder `adcdef7351e4c18a0129c50624cad4f7889e828b`.
Nothing here writes the catalogue or approves an entry.

| | |
|---|---|
| Original | `r3:lumberyard:temperate:large:1` @ `1e507be6393b5fb82f5fc1c0873b715c76e36e5f7eb2b8c70d225c1b5ba24f4f` |
| Placement contract | `7818060db4f8451c0c11f07e3cb1be7a28a3f7ff9b89b5efc11b42e3455265eb` |
| Job | From the greenwood rounds, straight across the open haul yard, to the dry-beam customs crates. The lane is 19 cells |
| Goods and terms | The approved Splitwood Slat only: one lot per finished shift, room for 8, buy 120, sell 80, under this yard's own merchant id |

Every material in this original is already registered. No finish was chosen for it.

## Patches (use one route)

- `all-new-yards-on-4986c5bf.patch`: every yard I have proven on this head so far, on a clean `4986c5bf`.
- `temperate-large-yard-1.patch`: this yard only, on top of the patch from my previous packet (`both-yards-on-4986c5bf.patch in desert-large-yard-1.zip`).

## Proven in one real Town

Temperate Town `civ:surface-v1:2131249359:-1:4`, origin `[-307, 9, 3424]`, 182 seconds in the installed game:

1. The customer walked from the paved road through the gate to the worker.
2. The worker finished a real shift, delivered one lot, and traded: bought at 120, sold at 80.
3. The next finished shift delivered more, leaving 2 on the shelf after 2 deliveries.
4. The normal Settings Save kept the records.
5. With the server stopped, a separate offline start recovered the same worker, workday, ledger, yard and road.

## Second site: placement only

Temperate Town `civ:surface-v1:1417612859:7:-9`, origin `[5819, 11, -6673]`. The stock placement and paving passed there. **The installed job has not been run on it.** The files are in `site-2-native-only`.

## Checks

- Yard test: 4 of 4 pass.
- The packed evidence passes the yard checker.
- Both patch routes apply cleanly, and the patched files are identical to the build I tested.
- I viewed all three pictures.

## To recheck

Apply a patch route to `4986c5bf`, then from the repository root:

    node PATH/recheck-yard-job.mjs PATH/evidence/temperate-large-yard-1-job-ready

## What remains

- Reseal the offline manifest after you apply the patch.
- The full job in a second Town, and the catalogue decision. Both are yours.
