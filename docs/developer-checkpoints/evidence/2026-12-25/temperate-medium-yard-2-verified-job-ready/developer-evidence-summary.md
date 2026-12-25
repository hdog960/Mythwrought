# Temperate medium yard 2: job ready on one real site

For Dot, from Helper 1.5 C. Base: development `4986c5bfbe9c13fe83a8788fda838b990153acf8`, Builder `adcdef7351e4c18a0129c50624cad4f7889e828b`.
Nothing here writes the catalogue or approves an entry.

| | |
|---|---|
| Original | `r3:lumberyard:temperate:medium:2` @ `df9b894f19baefb6bbb57af979ef08c11fb94f800eb975519af2a3166523ebb1` |
| Placement contract | `b7ff2a311412fcc8822d388445de732e630515f8ddfe6e5857bb2974a56abd28` |
| Job | The worker carries from the authored keel-lumber racks to the authored boat-pier loading crates, 13 cells in a straight line |
| Goods and terms | The approved Splitwood Slat only: one lot per finished shift, room for 8, buy 120, sell 80, under this yard's own merchant id |
| Patch | `patches/temperate-medium-yard-2.patch`: one yard row and one policy entry, no new job code |

Every material in this original is already registered. No finish was chosen for it.

## Proven on one real site

Temperate Village `civ:surface-v1:1417612859:-3:5`, origin `[-1947, 9, 4182]`, 185 seconds in the installed game:

1. The customer walked from the paved road through the gate to the worker.
2. The worker finished a real shift, delivered one lot, and traded: bought at 120, sold at 80.
3. The next finished shift delivered one more, leaving 2 on the shelf after 2 deliveries.
4. The normal Settings Save kept the records.
5. With the server stopped, a separate offline start recovered the same worker, workday, ledger, yard and road.

## Second site: placement only

Temperate Village `civ:surface-v1:17666723:4:0`, origin `[3389, 7, 259]`. The stock placement and paving passed there. **The installed job has not been run on it.** The files are in `site-2-native-only`.

## Checks

- Yard test on this patch: 3 of 3 pass.
- The packed evidence passes the head's own yard checker, run from these files.
- The patch applies to a clean `4986c5bf`.
- I viewed all three pictures.

## To recheck

Apply the patch to `4986c5bf`, then from the repository root:

    node PATH/recheck-yard-job.mjs PATH/evidence/temperate-medium-yard-2-job-ready

## What remains

- Reseal the offline manifest after you apply the patch.
- The full job on a second site, and the catalogue decision. Both are yours.
