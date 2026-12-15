# Joint Sunford City and second Desert Town native construction control

The two original signed placement and road chains share seed 1775983142, generator `mythwrought-world-ascension-v56`, and their observed pristine before-image. Their changed physical footprints have 11,043 whole X columns between them. The Town receipt leaves Pack 3 unobserved. The City receipt retains its 583 exact `pack3:024` rows across paving. The per-site terrain run codec roundtrips each original image, and both road receipts match every exact Pack 2 state and explicit base-air edit. [Receipt and storage reconciliation](manual14-city-town-receipt-deltas.json)

The first detached run stopped at the reviewed terrain index. It rejected 903 City cells and 390 Town cells in two normally registered material families. Recognizing the existing registry for Mountain V8-compatible profiles restored every original row without changing either receipt. The focused tests reproduced every terrain row and source pin in both published −88 terrain editions and refused incompatible profile and unregistered material inputs. [First raw result](manual14-city-town-v2-first-native.json) · [Material diagnosis](manual14-city-town-v2-authored-terrain-refusal.json)

The corrected control ran in 17.070 seconds on the post-v1264 native code at `08fcf0fe` with the reviewed terrain fix `77028b7b1625691569c46ac700f359759e01d6c5`. Warm and cold readback matched 236,850 authored terrain cells, 3,881 Pack 2 rows, 2,135 Manual 1/4 rows and their collision and selection boxes, 583 Pack 3 rows, and 1,048 Pack 5 rows. All 241 Manual 1/4 sections passed their native capacity checks. Five composed upper sections passed, peaking at 436,320 bytes. The temporary namespace charged 1,590,520 bytes under Chromium's string accounting model. Peak process RSS was 637,880 KiB. [Corrected raw result](manual14-city-town-v2-post-terrain-fix-native.json)

The temporary V2 directory uses two disjoint groups of legacy pages bound to their original signed inputs. Original terrain stays in the reviewed source index, and the candidate's editable schema-1 layer remains empty. The reviewed assembly then exercised the existing fenced writer, preserved both original placement and road receipt chains, and retired the proof when the live Pack 3 key changed. The two existing −88 editions retained their original construction path.

Run from a checkout containing the exact receiving owner and these committed original receipt references. Use fresh paths for both reports.

```powershell
node tools/civilization/inspect-manual14-city-town-receipts.mjs $deltaReport
node --test --test-concurrency=1 tests/civ-reviewed-authored-registered-terrain-native.test.mjs tests/civilization-terrain-preparation-protection.test.mjs
node --expose-gc tests/civ-city-town-manual14-expanded-native.mjs $mountReport
```

## Private installed V2 startup and recovery

Exact private v126601 `20261214-private-joint-city-town-expanded-rc1` used manifest `d2794ae5267a34c0f8d0701149e5c1226a3acd5ab73c5434573fff51fb7b4a2f`. The 46.739-second first run seeded only the original pristine save and reservation. Disconnected stock startup published the V2 fence and both original receipt chains. The original scope includes four grounded paved movement stops in each region from disclosed test poses. The remote Town retained the 583 City roof rows, and the independent disconnected Chromium process recovered every owner and receipt exactly. Stock resident Manual 1/4 vertices measured 5,340 in City, 16,956 in Town and 5,340 in cold City. All three observations had zero WebGL errors or upload faults. [First stock and cold](manual14-city-town-v126601-stock-cold.json.gz)

An independent profile copy placed one auxiliary original Manual 1/4 brick above the signed Town paver. The committed Place reached revision 2. The first cold harness waited for the pristine row count while the live renderer already exposed the correct 2,136 rows and 583 roof rows. The corrected 27.971-second continuation recovered revision 2 without another Place, then used stock Mine and a separate disconnected process to verify revision 3. The original 2,135 rows, City roof, Pack 2, Pack 5, historical schema-1 and all original receipts matched their initial state. [First edit attempt](manual14-city-town-v126601-first-edit-harness-timeout.json.gz) · [Stock Place recovery, Mine and cold](manual14-city-town-v126601-stock-edit-cold.json.gz)

A second profile copy lost only its matching fence key during the actual disconnected navigation. Stock displayed the protected-save refusal. Other owner hashes, both signed receipt chains and the historical save remained exact. The corrected browser body took 1.603 seconds. The first setup route returned an HTTP refusal before any key was modified. [Initial setup refusal](manual14-city-town-v126601-first-fence-setup-refusal.json.gz) · [Exact missing-fence stock refusal](manual14-city-town-v126601-missing-fence-cold.json.gz)

These installed checks cover the private reviewed construction, the scoped paving routes and the stock edit boundary. Ordinary arrivals, production admission and physical iPhone acceptance retain their separate gates.

```powershell
$env:VEILREACH_ORIGIN = $origin
$env:CIV_CITY_TOWN_V2_RELEASE = '20261214-private-joint-city-town-expanded-rc1'
$env:CIV_CITY_TOWN_V2_MANIFEST_SHA256 = 'd2794ae5267a34c0f8d0701149e5c1226a3acd5ab73c5434573fff51fb7b4a2f'
$env:CIV_CITY_TOWN_V2_PROFILE = $freshProfile
node tests/civ-city-town-v2-installed-browser.mjs $firstReport
```

After the first browser closes, copy that profile into two independent disposable directories. These commands run sequentially with their exact shared release and manifest.

```powershell
$env:CIV_CITY_TOWN_V2_ORIGINAL_PROFILE = $freshProfile
$env:CIV_CITY_TOWN_V2_PROFILE = $editProfileCopy
node tests/civ-city-town-v2-installed-browser.mjs $editReport --resume-edit $firstReport
$env:CIV_CITY_TOWN_V2_PROFILE = $fenceProfileCopy
node tests/civ-city-town-v2-installed-browser.mjs $fenceReport --missing-fence $firstReport
```
