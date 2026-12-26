# Business Pool 08 · Additional grain barns

**2 additional job-ready sources.** Each has one ordinary Town placement, an installed barn-worker shift, a paid grain transaction and an origin-stopped offline reopen. The stock pool reader accepted the enclosed receipts in memory against 504 admissions. No catalog or queue writes were made. Dot retains the second-site check.

[View the eight gameplay screenshots](screenshots.html) · [Inspect the two dispatchable entries](pool-dry-run.json)

## Applying the patch

The original four are in the separate archive `Business-Pool-08-Agriculture.zip` with SHA-256 `8f5d3f0c157f0f3ef7e14e34ce0360863e2daba1e052edc1005be3342e9c14a2`. Keep them intact. Apply the original `agriculture.patch` once, then apply this [incremental patch](agriculture-additions.patch). A checkout that already has the first patch needs only this second one.

```sh
git apply --check --whitespace=error /path/to/agriculture-additions.patch
git apply --whitespace=error /path/to/agriculture-additions.patch
git diff --check
node scripts/ci/build-stage-cache-manifest.mjs --check
node --test tests/civ-agriculture-additions.test.mjs
```

The first patch has SHA-256 `5f0e9869e493191743e871dc23d70e33eb95e9a86d2f6eee4bbd0570a7b93fdd`. This increment has SHA-256 `4ac89fb9e67d8f460cd6a78d38e03d3eed37c3bc3162e944115f45f2518596c0`. The new registry entries use the existing Town grain contract. Oakridge's intake-table belongs in grain-court at [28, 1, 11]. Its customer stays in intake. The patch corrects this fixture's room check, retains both exact fittings and requires the original passable route. The new tests cover the added bindings and rejection cases.

| Check | Revision |
|---|---|
| [Installed gameplay base and patch tests](verification/ag08-check.log) | `c164b129146402885f78ed0dd5f2d0c346171995` |
| [Later development patch tests](verification/ag08-latest.log) | `7ffcc320252e37d67c28c8246e13ca1b2717704e` |
| [Alpha scope](verification/alpha-1515-scope.mjs) | `ff853ff96e3eae37975ca63785f20cfe7b054d313e56d0263cc08bfa27db9563` |
| Frozen Builder | `adcdef7351e4c18a0129c50624cad4f7889e828b` |
| Builder tree | `37724a4ae58188243c8482dc97f36ba1cdc39b37` |

The later revision added a gatehouse and left the Alpha scope unchanged. The [exclusion check](verification/exclusions.json) compares exact IDs and versions against its approvals, 172 tracked evidence files and the four preserved jobs. It also lists screened prospects. Only entries in [the verified batch](batch.json) count here.

## Gameplay and evidence

The private build used the candidate writer on the 503-admission base and loaded its service worker into a fresh profile per source. The stock fixture helper mounted the native placement and paving pair. A test hook placed the Survival player on the authored visitor tile. Native approach checks covered both directions. The worker moved under the game clock through reception, return, storage and reception again. No worker position, stock, price or account was injected.

Each cycle added one `artifice:material:threshed-grain`. The player tapped Trade, Review offer, Confirm trade and Settings Save. The ledger shows one 120-coin purchase, zero units left at the counter, one in inventory, 880 coins in the player's wallet and 1,120 merchant funds. The interface can offer to sell the acquired item after confirmation.

A new Chromium process used the same saved profile offline after the origin refused connection. It loaded the game from the service worker and restored the worker, roads, fixtures, six owner banks and byte-identical paid ledger and initial workday. The visit audit contains three document visits and both closed session pins. Profiles are excluded. Initial attempts that failed the stock History chronology check were discarded. The accepted runner delays the empty setup page response so the observer has time to receive its request. All game checks and the stock custody helper are unchanged. Both accepted installed reports pin [grain-observed.mjs](runners/grain-observed.mjs), which ran from the private game root. [grain-install.mjs](runners/grain-install.mjs) is the earlier runner for comparison.

## Oakridge Seven-Bay Harvest Exchange

- Exact source `r1:farm-barn:temperate:large:003` at `9d0d7a4e61c9351e53ac7ba4bbc58d173b53360842068e8e199ae7ce61a493b2`
- **Yarrowcross** · temperate Town · `civ:surface-v1:1417612859:4:-10` · origin [3421, 8, -7373] · zero turns · 3 paved cells · 82.707 seconds under supervision
- Worker `civ:surface-v1:1417612859:4:-10:r1-farm-barn-temperate-large-003:barn-worker` · appearance `aw:seed-trader` · stock policy `adventure:ad6:r1-farm-barn-temperate-large-003-grain-v1`
- Staff room `grain-court` to visitor room `intake` · visitor tile [43, 1, 17] · 27 route points · native movement ticks [864, 864]
- 7 mounted furnishings checked before and after reopen. The two service fixtures are intake-table (`pack4:059`, ID 172) at [28, 1, 11] and grain-storage (`pack4:057`, ID 170) at [8, 1, 23].
- [Counter](sites/oakridge/counter.png) · [Quote](sites/oakridge/quote.png) · [Purchase](sites/oakridge/confirmed.png) · [Offline reopen](sites/oakridge/cold-counter.png) · [Worker trace](sites/oakridge/report.json) · [Browser visits](sites/oakridge/visit-audit.json)

| Evidence | SHA-256 |
|---|---|
| [Receipt](sites/oakridge/job-ready-receipt.json) | `7ea2f7da9df220321cb50fd2aafab9f308ab3a5be35b46ba5867d805a3abb0fc` |
| [Installed report](sites/oakridge/report.json) | `0bb8004666bb0eb0d33df90c7917b0f6fa3072792b29311aa9b05c1039c4b49c` |
| [Native pair](sites/oakridge/pair.json) | `8c7fac223bd60dd8790c20138a6c566db6cfe87f17edbc3822a6a3e39ab2d50e` |
| [Private manifest](sites/oakridge/private-manifest.json) | `97ac51e3ba12baa65b32552d690b14e03779421ce5708f191242574219577b6a` |
| [Native report](sites/oakridge/native-report.json) | `6b2ce3da338ce69a9f1d34965f4641fcdbd7ed1ccce9e6074f3333da09c3e8c6` |
| [Paid ledger](sites/oakridge/ledger.json) | `6cb0bda0b10d2130e3650fe144e673e7e780462c69a7e35e620cccd65fc08d8b` |
| [Saved workday](sites/oakridge/workday.json) | `7c084bce37fecbb9e9dacad58996ee03d1d5710df5e05f65f159e82e7d68cd32` |
| [Intrinsic report](native-inputs/oakridge/intrinsic.json) | `139329874d5400e5b3b07dad7f5ee5f8fcc2ae5bbed0856a156548a06bb21707` |
| Placement contract | `4a6065e6c13a15527185c70e59230dc77a2dde8b9778259bea3cd270b1fc1ffc` |

## Sunthresh Three-Ridge Granary

- Exact source `r1:farm-barn:desert:large:002` at `dacc14f23bc84569bbbc33959dc562243f5e6f3d918d521ae55f18e4bad60587`
- **Ochrespan** · desert Town · `civ:surface-v1:1417612859:-24:18` · origin [-17939, 9, 14089] · zero turns · 2 paved cells · 69.721 seconds under supervision
- Worker `civ:surface-v1:1417612859:-24:18:r1-farm-barn-desert-large-002:barn-worker` · appearance `aw:seed-trader` · stock policy `adventure:ad6:r1-farm-barn-desert-large-002-grain-v1`
- Staff room `thresh` to visitor room `intake` · visitor tile [45, 1, 16] · 26 route points · native movement ticks [824, 824]
- 12 mounted furnishings checked before and after reopen. The two service fixtures are intake grain (`pack4:057`, ID 170) at [38, 1, 6] and thresh table (`pack4:059`, ID 172) at [38, 1, 48].
- [Counter](sites/sunthresh/counter.png) · [Quote](sites/sunthresh/quote.png) · [Purchase](sites/sunthresh/confirmed.png) · [Offline reopen](sites/sunthresh/cold-counter.png) · [Worker trace](sites/sunthresh/report.json) · [Browser visits](sites/sunthresh/visit-audit.json)

| Evidence | SHA-256 |
|---|---|
| [Receipt](sites/sunthresh/job-ready-receipt.json) | `efd570ec9f21509e6a27288c32b9667f798089cdaf72e71d32fc85397ce5f12b` |
| [Installed report](sites/sunthresh/report.json) | `d3a1cad3b37e5ba8083a47ee83b624a0bf447fa9a744f0251eeae86904c683d1` |
| [Native pair](sites/sunthresh/pair.json) | `d88cd06887819289f863985aa816a63d9a6f6d5012e7ae2217295acf4ff5f96c` |
| [Private manifest](sites/sunthresh/private-manifest.json) | `97ac51e3ba12baa65b32552d690b14e03779421ce5708f191242574219577b6a` |
| [Native report](sites/sunthresh/native-report.json) | `c56c7145026551ed256e622bb058c50e4724e789d6916203f544d1eb53b7d966` |
| [Paid ledger](sites/sunthresh/ledger.json) | `81078bdeace96caeca11cdad18d451c699faf5234c7cd93e391619fe71da8fde` |
| [Saved workday](sites/sunthresh/workday.json) | `03a47b0898be8f61b64ee1ab38d0a0769eaf3088e4a82cfffa51768dbba4db5a` |
| [Intrinsic report](native-inputs/sunthresh/intrinsic.json) | `fd2939fee4f0725818ce129a6b40784c2c0ff059130fe05057ff24eebc23c37a` |
| Placement contract | `63184b5390fd271fe1d8da537436256400edb17524d72bdc750cc85add22c8b0` |

## Rechecking the archive

Run `sha256sum -c SHA256SUMS` inside this directory. For an offline check of the saved evidence, run `bash verify.sh /path/to/patched-game` with both patches applied to the gameplay base. The script reads the archive and game. It does not launch a browser or rerun a lot search.

The [archived input check](verification/source-and-install.log) verified each native dependency set and all 1,924 private assets. The [Oakridge replay](verification/oakridge-replay.log) and [Sunthresh replay](verification/sunthresh-replay.log) inspected the archived paved worlds on the patched gameplay revision. The native probes used the authenticated source in the existing Town hearth audit's ID list. Their original and in-memory probe hashes appear in each summary. Each intrinsic report retains its full batch and 623 dependency pins. The two differing files for each isolated trial are under `native-inputs`. Those files describe the exact probe environments and may include unqualified prospects. The installed build used the merged registry and rechecked each selected binding and placement against the frozen Builder. The private overlays contain pending candidate data for reproducing the sealed install only. Keep those overlays and trial files out of development.

A native summary records the pre-install stage. The later installed report and its pinned receipt establish the functional result. The [stock reader check](pool-dry-run.json) covers only the new receipts in this archive. No mill, greenhouse, extra economy terms or two-site catalog credit are included.
