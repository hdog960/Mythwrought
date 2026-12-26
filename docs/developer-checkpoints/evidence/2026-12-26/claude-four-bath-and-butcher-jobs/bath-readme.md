# Two Town bathhouses: attendant job proven at one site each

**For the pool only. Nothing here is cataloged, approved or published.**

| | Mossbasin Cross-Gallery Baths | Rimevault Seven-Chamber Bathhouse |
|---|---|---|
| Original | `r1:bathhouse:enchanted-forest:large:002` | `r1:bathhouse:snow:large:003` |
| Version | `13af44c0d8a97a105c6b8939cc7474cfc4b77b83def3491a020285f11c758c9b` | `41f1e3d86942fa81c18ee3e8df538e5f1c188ad09801cc7cffd7fcf3b7a9b7c4` |
| Placement contract | `b5234493352b47c0f8990d1abe19bd0dedae9540e358246d5044dca52c9572b7` | `50088fe1a265fa8a90f50c5bb338f39a4ca32b82850c27e3d8cbd00806ef27dd` |
| Site | Forest Town `167826651 [7,5]` | Snow Town `-1828312652 [6,-5]` |
| Lot | `[5735,7,4265]`, quarter turn, 36 x 45 | `[4906,10,-3525]`, no turn, 86 x 78 |
| Native placement | 15 s | 31 s |
| Installed run | 58 s, passed | 183 s, passed |
| Attendant's walk | changing room to east bath, 1,074 ticks each way | west changing room to west dry bath, 2,342 ticks each way |

Both lots are clear of all 523 site pairs committed at #544. I cannot see Dot's live queue.

## What each run shows

The visitor walks in from the paved road on the building's own floor. "Use the bathing court" is not offered on the road. It appears only while the attendant stands in the bath, and using it records the visit. After a normal Settings Save the server stops, and a separate offline browser start recovers the same attendant, visit and world. Both visitors ended at full health. `report.json` also has `duty`, the attendant's own movements as the game reported them.

## What is reused and what is new

- **Service:** the existing `bath-attendant` job, worker look and bathing-court visit. No price, item or stock.
- **Fixtures:** only each building's own labelled ones, a changing-room chest and a bath bench or seat.
- **Shipped files:** five existing ones, no new file: `original-forest-bathhouses`, `original-frostspire-bath`, `ordinary-town-baths` and `ordinary-theater-hill` (exact sources join the existing hill list, as Frostspire did). The usual reseal is needed.
- **Developer files:** the workday rule for Rimevault, the Town placement tool and candidate preparer for registered Town baths, and `tests/civ-registered-bath-browser.mjs`, one installed runner for any registered bath.
- **Dot's bath verifier:** it assumed no turn and a stone floor. It now reads the turn and floor from the building's own row. Mossbasin needs both.

## Check it

```
git apply town-baths-1.patch
node --test tests/civ-town-bath-rows.test.mjs tests/civ-cliffstep-town-bath.test.mjs tests/civ-frostspire-bath.test.mjs
node BUNDLE/verify-bundle.mjs
```

Second site for the catalog (`stock-native-workday.json` is in each evidence folder):

```
node tools/civilization/audit-original-city-service-terrain.mjs BUILDER OUT.json SEED mythwrought-world-ascension-v120 X,Z ORIGINAL --town-hearth-workplaces=stock-native-workday.json --pave-hearth-workplaces --capture-public-approach-course --turn=TURN --terrain-reach=96 --terrain-center=X,Z
```

A second Mossbasin lot is already placed natively and clear of the same 523 sites: Forest Town `1417612859 [-7,2]`, lot `[-4948,10,1899]`, 24 s. Its files are in `second-town-native-only/`. No browser has run there.

## Worth knowing

- Each run used its own test build (`private-manifest.json`). Mossbasin's held only its own row. Rimevault's also held two bath rows that are not proven yet and are not in this patch.
- Mossbasin's inside picture shows the bath and the service button, but not the attendant, who stood one block behind the camera. Rimevault's shows the attendant.
- Two older tests, one for Cragsteam and one for Stonefall, fail the same way on clean #544: they still expect those baths to be uncataloged.
- Not run: a second installed site, prefab or site receipts, the MSI, a phone, the catalog writer or the full test suite.
