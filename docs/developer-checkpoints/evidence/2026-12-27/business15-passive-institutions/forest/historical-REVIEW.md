# Lane 15 · Private installed access on #609

Use receipts.json for the sites included in this archive. Each site directory has its own original report.json, cold-audit.json, six PNGs, reviewer notes, job-ready-receipt.json, and independent validate.json. The code and dispatch references cover both reserved inputs. Only the sites in receipts.json have installed evidence in this packet.

| Directory | Original | Village | Seed and region | Origin, turn 0 | North door |
|---|---|---|---|---|---|
| forest | Feybrook Luminous Spore Annex | Rowanbrook | 27070 [−1,2] | [−444,7,1837] | [−416,9,1838] |
| desert | Ashsong Cinderglass Rune Hall | Dunestead | 181 [−6,6] | [−4247,8,5020] | [−4218,10,5021] |

Both use the authenticated #596 native placement and paving bytes. The original SHA-256 of Lane15-596-Feybrook-Ashsong-native.zip is 84203f9a0a3795b2006dc8626cc4d4d27afde122d771a1eed0e94441ad9acfc5. Its 54 member checks passed before dispatch. No new terrain or placement was generated. The #609 intake, executable closure and game manifest were checked separately. The stage cache matches all 2,061 tracked entries on release 20261224-v1562647.

Root reported checking the complete proposed geometry at rev1160 and reserving both plots at rev1161. The original historical observations still say pending-root-reservation at rev1123. The external historical owner files are needed only to reproduce those observations. The review compares their 591 registry records individually against #609. Root retains current ownership and admission decisions. The private tests did not write the queue, registry, game code or published builds.

## Reading the evidence

- The six authored room access points, the standing cells next to the inactive visitor bench and work table, and the return inside the gate are indexed in report.visit.stops. Match each index to report.visit.completed. The actual crossings are report.forward and report.reverse. The tour uses consecutive grounded walk inputs, including the internal door. The original panels are open. There is no new job or claim about trade or interactive furniture.
- Grounded exterior camera seats, the initial road stance and the independent cold hall stance are separate. The live walk has no intermediate repositioning. The broad warm exterior views alone cover every source owner. Each view records three actual draw samples, complete source-center bounds and the projection of all eight corners per voxel. The installed renderer is Chromium with Mesa llvmpipe in the stock Economy preset. Balanced framing measures composition independently of the render preset.
- The normal Settings Save control and confirmation were observed. settings-save.png was taken after closing the menu. Read report.settingsSave and report.statusAfterClosingMenu for the exact text. report.before, report.saved and report.cold contain the bank hashes, pavers, revisions, fixtures and door state. The second Chromium process opened the same isolated stored world with the origin already refused and offline mode set before navigation. The game document came from its own service worker. The cold hall shot checks the separately grounded receiving hall. It does not prove a persisted player pose.
- The scoped qualification marker is checked on both boots and restricts natural births in that private session. No browser profile or historical ownership export is distributed. pre-save-summary.json references the two earlier timer errors. Those aborted attempts were retained separately and contribute no observations to these receipts.
- The first stock test command lacked a tracked forge fixture in the sparse checkout. logs/stock-with-fixture.log records the corrected run with the genuine file restored. logs/stock-final.log records the same checks on the final timer fix. Its two optional external Carpenter and Mining fixture cases were skipped. All 23 executed checks passed. The independent receipt verifier also checks 14 negative cases per site and a private projection. No production writer is invoked.

## Validate without launching the game

In a clean detached checkout of the pinned repository with its historical registry object, use Linux x64 Node 24.22.3 and frozen Builder adcdef7351e4c18a0129c50624cad4f7889e828b, tree 37724a4ae58188243c8482dc97f36ba1cdc39b37. Point R to the absolute extracted folder, BUILDER to the frozen checkout, CLAIMS and PAIRS to the original rev1123 exports. The patch touches the developer browser harness and three developer helpers. It leaves all gameplay assets intact.

```bash
set -euo pipefail
(cd "$R" && sha256sum -c SHA256SUMS)
test "$(git rev-parse HEAD)" = 5e93da2072c532922f231c4956b704b7ba4a9a7f
git apply --check "$R/Lane15-609.patch"
git apply "$R/Lane15-609.patch"
node --experimental-vm-modules "$R/verify-closure.mjs"
flags=(--queue-revision=1123 --owner-snapshot="$CLAIMS" --owner-pairs="$PAIRS"
  --owner-sha256=d7fbf93d290cf34cea614e6651789b718400efa1d55300d099ce91f9e5722c24
  --owner-pairs-sha256=e61fd2d2f947e209c79d3858e2763742362990282e5760636ecec89694922b4f)
for k in forest desert; do
  test -f "$R/$k/job-ready-receipt.json" || continue
  node "$R/owner-recheck.mjs" "$R/$k" "${flags[@]}" | cmp - "$R/$k-owner-recheck.json"
  node "$R/verify.mjs" "$BUILDER" "$R/$k" "${flags[@]}" | cmp - "$R/$k/validate.json"
done
```

The recorded elapsed times are cumulative milliseconds from each installed runner. The offline interval begins at elapsed.saved after origin shutdown. Verification opens the exact retained stage bytes, checks all access and source pins, recomputes camera and route expectations, compares the original PNG hashes and reads the cold custody audit. It needs no browser or player save.
