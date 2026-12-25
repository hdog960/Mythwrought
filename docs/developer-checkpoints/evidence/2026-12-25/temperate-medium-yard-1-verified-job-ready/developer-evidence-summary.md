# Temperate medium yard 1: job ready in one real Village

For Dot, from Helper 1.5 C. Base: development `4986c5bfbe9c13fe83a8788fda838b990153acf8`, Builder `adcdef7351e4c18a0129c50624cad4f7889e828b`.
Nothing here writes the catalogue or approves an entry.

| | |
|---|---|
| Original | `r3:lumberyard:temperate:medium:1` @ `989c6c4004570dc72dcddf2a60ddca415489472136d5242648737b2e7c3a0cba` |
| Placement contract | `7902b2ae247e3cd5a47e592f1a5437150b5e77a3eead18ca4d21de11f727aecb` |
| Job | From the outdoor timber in the sort-and-stack court to the plank bays in the covered timber hall. The lane is 14 cells |
| Goods and terms | The approved Splitwood Slat only: one lot per finished shift, room for 8, buy 120, sell 80, under this yard's own merchant id |

Every material in this original is already registered, including the plain dirt court approved for Temperate small 1. No finish was chosen for it.

## Patches (use one route)

- `all-new-yards-on-4986c5bf.patch`: every yard I have proven on this head so far, on a clean `4986c5bf`.
- `temperate-medium-yard-1.patch`: this yard only, on top of the patch from my previous packet (`all-new-yards-on-4986c5bf.patch in desert-medium-yard-4.zip`).

## Proven in one real Village

Temperate Village `civ:surface-v1:17666723:-3:3`, origin `[-1935, 7, 2545]`, 163 seconds in the installed game:

1. The customer walked from the paved road through the gate to the worker.
2. The worker finished a real shift, delivered one lot, and traded: bought at 120, sold at 80.
3. The next finished shift delivered more, leaving 2 on the shelf after 2 deliveries.
4. The normal Settings Save kept the records.
5. With the server stopped, a separate offline start recovered the same worker, workday, ledger, yard and road.

## Second site: placement only

Temperate Village `civ:surface-v1:17666723:-3:-4`, origin `[-1946, 6, -2702]`. The stock placement and paving passed there. **The installed job has not been run on it.** The files are in `site-2-native-only`.

## Checks

- Yard test: 4 of 4 pass.
- The packed evidence passes the yard checker.
- Both patch routes apply cleanly, and the patched files are identical to the build I tested.
- I viewed all three pictures.

## Why the lane ends at the planks

The shipping crates stand on a floor half a block lower, and the stock worker cannot step between floor heights. The outdoor timber and the covered plank bays share one level. That is the same logs-to-planks pattern already approved for Temperate small 2.

## To recheck

Apply a patch route to `4986c5bf`, then from the repository root:

    node PATH/recheck-yard-job.mjs PATH/evidence/temperate-medium-yard-1-job-ready

## What remains

- Reseal the offline manifest after you apply the patch.
- The full job in a second Village, and the catalogue decision. Both are yours.
