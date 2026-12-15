# v1269 stock Windcut Kite clock rehearsal

Use the immutable v1269 product `55410450e67e91c97a46765ea8909504ff6bdd04`, release `20261214-ordinary-expanded-placement-and-windcut-clock-rc1`, and manifest SHA-256 `67d38cd4d7606ec947c26ffb0e2f899b3ad18b4ffb5a815b05ebb0ab850fc144`. The manifest has 1,502 assets. Use a separate detached checkout with original Git bytes if the existing preview is unavailable. The canonical writer schedules the installed lane. [Shared tools and preview setup](../../../CROSS_CODEX_CONTINUITY.md#shared-tool-setup)

The runner installs the exact worker in a new, dedicated Chromium profile. It preserves the ordinary RPG schema-1 slot, draws the signed seed `27206` through stock New World with the `windfold-needlewalk` botany selector, chooses Duplicative RPG and starts the first life at the normal spawn. The supported 382-position original route supplies 350 stock surface targets, followed by the Windcut lift, ten original crown positions and eight habitat legs. The live birds must pass the original flight threshold and land on their original perches. Both stock Collect actions must grant their original quill once, with claim, lifetime time, recording, and raw Gathering ledger checks. The exact saved result reopens in a separate offline Chromium process. [Native producer/consumer comparison](duplicative-rpg-v93-windcut-molt-clock-native.log) · [Native original route](duplicative-rpg-v93-first-ascent-stock-motion-native.log)

Syntax and served preflight passed against the immutable v1269 preview on port `49255`, before launching Chromium. The preflight verified the manifest, original main, stock world, fauna and Gathering module bytes and the shell/worker release markers. A deterministic controller check confirmed that a walking timeout releases forward and that the default unbounded batch behavior still completes.

From the immutable stage checkout, run the loopback preview in a separate terminal if needed. Replace `4173` with the assigned free port.

```powershell
node tools/devkit/preview.mjs 4173
```

From the runner checkout, set the tool paths from the existing developer environment and run the syntax and exact served-byte preflight. The preflight may be run without `VEILREACH_ORIGIN` to verify the native source and route fixtures without a preview.

```powershell
$env:VEILREACH_ORIGIN = 'http://127.0.0.1:4173/'
$env:DUPLICATIVE_KITE_BUILD = '20261214-v1269'
$env:DUPLICATIVE_KITE_RELEASE = '20261214-ordinary-expanded-placement-and-windcut-clock-rc1'
$env:DUPLICATIVE_KITE_MANIFEST = '67d38cd4d7606ec947c26ffb0e2f899b3ad18b4ffb5a815b05ebb0ab850fc144'
$runName = 'mw-kite-' + [guid]::NewGuid().ToString('N').Substring(0, 8)
$env:DUPLICATIVE_KITE_PROFILE = Join-Path $env:TEMP $runName
$env:DUPLICATIVE_KITE_REPORT = Join-Path $env:TEMP ($runName + '.json')
node --check tests/duplicative-rpg-windcut-kite-clock-browser.mjs
node tests/duplicative-rpg-windcut-kite-clock-browser.mjs --preflight
node tests/duplicative-rpg-windcut-kite-clock-browser.mjs
```

If an attempt has the complete `saved` proof and exact `savedPose` but stops before the offline result, keep its profile and first report. Use the same origin and package, the installed profile or its isolated copy, and a fresh output path. The cold-only command checks the exact saved proof rather than replaying the original approach.

```powershell
$initialKiteReport = $env:DUPLICATIVE_KITE_REPORT
$env:DUPLICATIVE_KITE_REPORT = Join-Path $env:TEMP ($runName + '-cold.json')
node tests/duplicative-rpg-windcut-kite-clock-browser.mjs --cold-from $initialKiteReport
```

This rehearsal covers installed acquisition and current-life cold recovery of the two original quills. Reading the Needle, the complete installed eight-chapter journey, historical browser replay and physical iPhone acceptance retain their separate evidence requirements.

The walking budget is 15 minutes of aggregate wall time across the surface, crest, habitat and perch legs. A refused point or expired budget releases forward and retains the last observed point and completed approach in the report. The natural flight observation has a separate three-minute budget. The runner closes its own browser context on interruption and retains the profile and last saved report.
