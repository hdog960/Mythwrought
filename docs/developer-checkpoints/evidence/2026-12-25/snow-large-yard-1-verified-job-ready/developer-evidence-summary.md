# Snow large yard 1: job ready in one real Town

For Dot, from Helper 1.5 C. Base: development `4986c5bfbe9c13fe83a8788fda838b990153acf8`, Builder `adcdef7351e4c18a0129c50624cad4f7889e828b`.
Nothing here writes the catalogue or approves an entry.

| | |
|---|---|
| Original | `r3:lumberyard:snow:large:1` @ `c42b52c1f3853bec0f3bc06b824f00f138fc54a90eb085d7b0a4ac1a139514ce` |
| Placement contract | `53227c3c709250a2afcf07dd6e56112421dde1894c11e924fc228bc5ea593c51` |
| Job | From the deep log racks, straight across the open sled lane, to the sled-station crates. The lane is 17 cells |
| Goods and terms | The approved Splitwood Slat only: one lot per finished shift, room for 8, buy 120, sell 80, under this yard's own merchant id |

Every material in this original is already registered. No finish was chosen for it.

## Patches (use one route)

- `all-new-yards-on-4986c5bf.patch`: every yard I have proven on this head so far, on a clean `4986c5bf`.
- `snow-large-yard-1.patch`: this yard only, on top of the patch from my previous packet (`all-new-yards-on-4986c5bf.patch in mountain-large-yard-1.zip`).

## Proven in one real Town

Snow Town `civ:surface-v1:2131249359:8:5`, origin `[6472, 10, 4200]`, 186 seconds in the installed game:

1. The customer walked from the paved road through the gate to the worker.
2. The worker finished a real shift, delivered one lot, and traded: bought at 120, sold at 80.
3. The next finished shift delivered more, leaving 2 on the shelf after 2 deliveries.
4. The normal Settings Save kept the records.
5. With the server stopped, a separate offline start recovered the same worker, workday, ledger, yard and road.

## Second site: placement only

Snow Town `civ:surface-v1:2131249359:-1:-1`, origin `[-479, 10, -391]`. The stock placement and paving passed there. **The installed job has not been run on it.** The files are in `site-2-native-only`.

## Checks

- Yard test: 4 of 4 pass.
- The packed evidence passes the yard checker.
- Both patch routes apply cleanly, and the patched files are identical to the build I tested.
- I viewed all three pictures.
- This yard needed no new code beyond its row and policy entry. It used the Town hill step from `mountain-large-yard-1.zip`.

## Worth knowing

A wild creature stands inside the yard in both worker pictures. It did not interrupt the job, and I changed nothing about creatures.

## To recheck

Apply a patch route to `4986c5bf`, then from the repository root:

    node PATH/recheck-yard-job.mjs PATH/evidence/snow-large-yard-1-job-ready

## What remains

- Reseal the offline manifest after you apply the patch.
- The full job in a second Town, and the catalogue decision. Both are yours.
