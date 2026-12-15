# Joint Sunford City and second Desert Town native construction control

The two original signed placement and road chains share seed 1775983142, generator `mythwrought-world-ascension-v56`, and their observed pristine before-image. Their changed physical footprints have 11,043 whole X columns between them. The Town receipt leaves Pack 3 unobserved. The City receipt retains its 583 exact `pack3:024` rows across paving. The per-site terrain run codec roundtrips each original image, and both road receipts match every exact Pack 2 state and explicit base-air edit. [Receipt and storage reconciliation](manual14-city-town-receipt-deltas.json)

The first detached run stopped at the reviewed terrain index. It rejected 903 City cells and 390 Town cells in two normally registered material families. Recognizing the existing registry for Mountain V8-compatible profiles restored every original row without changing either receipt. The focused tests reproduced every terrain row and source pin in both published −88 terrain editions and refused incompatible profile and unregistered material inputs. [First raw result](manual14-city-town-v2-first-native.json) · [Material diagnosis](manual14-city-town-v2-authored-terrain-refusal.json)

The corrected control ran in 17.070 seconds on the post-v1264 native code at `08fcf0fe` with the reviewed terrain fix `77028b7b1625691569c46ac700f359759e01d6c5`. Warm and cold readback matched 236,850 authored terrain cells, 3,881 Pack 2 rows, 2,135 Manual 1/4 rows and their collision and selection boxes, 583 Pack 3 rows, and 1,048 Pack 5 rows. All 241 Manual 1/4 sections passed their native capacity checks. Five composed upper sections passed, peaking at 436,320 bytes. The temporary namespace charged 1,590,520 bytes under Chromium's string accounting model. Peak process RSS was 637,880 KiB. [Corrected raw result](manual14-city-town-v2-post-terrain-fix-native.json)

The temporary V2 directory uses two disjoint groups of legacy pages bound to their original signed inputs. Original terrain stays in the reviewed source index, and the candidate's editable schema-1 layer remains empty. Reviewed publication still requires its own Pack 3 receiving, fenced world proof and exact receipt ownership. Browser and physical device verification and the settlement catalog admission remain open.

Run from a checkout containing the exact receiving owner and these committed original receipt references. Use fresh paths for both reports.

```powershell
node tools/civilization/inspect-manual14-city-town-receipts.mjs $deltaReport
node --test --test-concurrency=1 tests/civ-reviewed-authored-registered-terrain-native.test.mjs tests/civilization-terrain-preparation-protection.test.mjs
node --expose-gc tests/civ-city-town-manual14-expanded-native.mjs $mountReport
```
