# Same-origin v1272 to v1276 Needlewatch continuation

The existing Duplicative RPG upgrade runner can carry an earned Windcut or Needlewatch checkpoint into the corrected v1276 package. It uses the stock **Check game update** action, verifies the previous and new installed cache against each published manifest, and starts Chromium independently with the network disabled to verify the new worker and the same saved life. The source profile stays closed. The test runs on a fresh copy at the exact origin in the prior witness.

| Package | Runtime commit | Manifest SHA-256 |
| --- | --- | --- |
| v1272 | `6e115d90ebcb0be3a4c2bf43f035a6c2a6362db1` | `dd076254f08ebdd54fce9b890c594f8c4374343f804a7260fb4f6e7be2f51669` |
| v1276 | `e71b95566203e4e15c3aa57237a3d7c74379762a` | `619a920b8e15a90908c3ab279500550165ab3275436f922889e5e20528bd9ec6` |

The [v1272 A3 witness](duplicative-rpg-v1272-stock-kite-clock-a3.json) pins seed 27206, original v93, revision 7, the active SHA-256 `47ad6481c1c8dee7fa68afe6c64b684a85e77888d5a1675ff358118ca76a1342` and the two exact original Kite receipts. The runner compares the active recording and both available checkpoint heads, inventory, equipment, Journal, each lifetime’s raw GI2 ledger hashes, and all seven schema-1 saves. It also hashes every stored retired recording. A3 has zero retired lives. Its upgrade can establish that the archive stayed empty. Installed verification of intact nonempty retired data requires a separate genuinely earned source checkpoint that contains retired recordings.

Use full clean checkouts at the two package commits, an installed Chromium, and the shared Playwright tool path. Set the port to the witness origin. A3 used `49259`. The first command verifies the packages and witness without a browser, profile copy, or listener. The canonical lane owner must make the origin available before the existing upgrade runner can bind that port. Keep the serving v1272 preview and original profile intact until that scheduled transition.

```powershell
$env:DUPLICATIVE_UPGRADE_PREVIOUS = '<full exact v1272 package checkout>'
$env:DUPLICATIVE_UPGRADE_NEXT = '<full exact v1276 package checkout>'
$env:DUPLICATIVE_UPGRADE_NEXT_MANIFEST = '619a920b8e15a90908c3ab279500550165ab3275436f922889e5e20528bd9ec6'
$env:DUPLICATIVE_UPGRADE_PORT = '49259'
$env:DUPLICATIVE_UPGRADE_WITNESS = 'docs/developer-checkpoints/evidence/2026-12-14/duplicative-rpg-v1272-stock-kite-clock-a3.json'
node tests/duplicative-rpg-upgrade-browser.mjs --needlewatch --preflight

# Use the closed profile that actually produced the witness and fresh destinations.
$env:DUPLICATIVE_UPGRADE_SOURCE_PROFILE = Join-Path $env:TEMP 'closed-original-kite-profile'
$env:DUPLICATIVE_UPGRADE_PROFILE = Join-Path $env:TEMP 'mw-v1276-needlewatch-upgrade-01'
$env:DUPLICATIVE_UPGRADE_REPORT = Join-Path $env:TEMP 'mw-v1276-needlewatch-upgrade-01.json'
node tests/duplicative-rpg-upgrade-browser.mjs --needlewatch
```

A previously accepted chapter report and its matching closed profile can replace A3 in the same command. The upgrade report carries the verified checkpoint and the original chapter count into the existing stock continuation. For a source that has already finished Reading the Needle, chapter 7 can begin directly at its genuine saved Survey Vault stance. A3 itself has zero completed chapters and starts at First Ascent. From any intermediate point, select chapter 7 to run only the unfinished chapters.

After the upgrade runner finishes and closes its listener, serve the exact v1276 checkout at that same origin with the existing `tools/devkit/preview.mjs`. The continuation makes another fresh copy so the successfully upgraded checkpoint remains recoverable.

```powershell
$env:VEILREACH_ORIGIN = 'http://127.0.0.1:49259/'
$env:DUPLICATIVE_KITE_BUILD = '20261214-v1276'
$env:DUPLICATIVE_KITE_RELEASE = '20261214-original-needlewalk-owner-rc1'
$env:DUPLICATIVE_KITE_MANIFEST = $env:DUPLICATIVE_UPGRADE_NEXT_MANIFEST
$env:DUPLICATIVE_READING_SOURCE_PROFILE = $env:DUPLICATIVE_UPGRADE_PROFILE
$env:DUPLICATIVE_READING_PROFILE = Join-Path $env:TEMP 'mw-v1276-needlewatch-chapter-07'
$env:DUPLICATIVE_READING_REPORT = Join-Path $env:TEMP 'mw-v1276-needlewatch-chapter-07.json'
node tests/duplicative-rpg-v93-reading-stock-browser.mjs --resume $env:DUPLICATIVE_UPGRADE_REPORT 7
```

Dry verification matched both package manifests, the 1,502 and 1,503 worker asset inventories, the two indexed shell hashes, and the published A3 report. A separate fetch verified the exact v1276 manifest on its immutable preview. The live v1272 origin and its A3 profile were left alone. Installed upgrade, continuation, and physical iPhone acceptance remain pending.
