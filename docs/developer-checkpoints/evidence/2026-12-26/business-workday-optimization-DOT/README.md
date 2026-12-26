# Bakery workday timing · second-site handoff

Base development commit `ebadecc5ebe174536c12a59d72507c6f27de0e2e`. The patch changes the installed bakery test runner and its historical runner check. No game, timing, movement, stock, Save, camera, visual-progress, browser-audit or first-site evidence files change.

## Where the time goes

The two recent published second-site runs used the stock two-stop customer path. Both run full native checks for the paired approaches. The runner still honors BAKERY_FULL_WALK. All figures below are seconds. The published measurements come from both pinned review bundles and were independently replayed with the original receipts. Neither first site was relaunched.

| Published run | Walk complete to first staffed screenshot | Paid segment | Paid to refill confirmed | All three | Whole reported job |
|---|---:|---:|---:|---:|---:|
| #559 Rimegrain A, seed 1518278573 | 505.6 | 297.2 | 283.6 | 1,086.4 | 1,710.6 |
| #559 Rimegrain B, seed 27611 | 77.2 | 67.9 | 55.6 | 200.7 | 374.9 |
| #560 Saffronflint A, seed 86 | 363.2 | 117.1 | 239.9 | 720.2 | 947.3 |
| #560 Saffronflint B, seed 27051 | 52.8 | 11.2 | 37.3 | 101.3 | 170.6 |

The A rows are historical measurements from earlier builds. Comparisons across environments do not estimate the patch effect. The runner's nine wall marks include UI and capture overhead and start after native planning. The in-page trace uses its own clock. Intervals below use differences within that trace. Observations are sampled at 150 ms when the renderer can service them, so treat transitions as approximate.

| B trace | First observed walk to staffed cycle 1 | Staffed to departure | Oven return | Bake | Back to counter | Actual refill trip |
|---|---:|---:|---:|---:|---:|---:|
| #559, 38 route points | 70.284 | 78.010 | 20.216 | 5.053 | 20.220 | 45.489 |
| #560, 27 route points | 52.383 | 13.803 | 14.100 | 4.945 | 14.312 | 33.357 |

The first supply requires an outbound trip, a station pause, return, baking and a second outbound trip. In desert-village-workplaces.mjs, servesAtStation requires a grounded customer and a completed delivery. In workplace-citizen.mjs the serving branch keeps the worker on duty until the customer steps away. The 900-second waits are deadlines. Time spent by the automation at that counter directly postpones departure. Reducing this delay leaves every actual trip and work interval intact.

## Change

* Check the stock trade dialog label and visible Bread heading together. Pair offer visibility with a fresh IndexedDB read. Require that read to match the preceding ledger hash before the next quote.
* Read the live quote text alongside its screenshot and finish both before confirming. Use a real touchscreen tap at the center of an enabled, visible, unobstructed commerce button. Fall back to the normal locator tap if hit testing is inconclusive. There is no retry after a dispatched tap. The stock confirmation, paid action, balances and exact ledger prefix must all match.
* Read the committed ledger, staffed worker and customer concurrently. Assert the worker's exact cycle at each trade and refill. Keep both real step-aside and return walks. Record eleven additional monotonic service marks.
* The reviewer binds current proof to the actual runner bytes. Updating it would invalidate published evidence that names the previous runner. The compatibility branch accepts that digest only for six exact published report hashes from #538, #547, #558, #559 and #560. Existing native, manifest, service, ledger, cold custody and image checks still run. Keep any other unpublished old-runner jobs with their original checkout. No general legacy acceptance was added.

## Matched installed canary

Only Saffronflint B was rerun. One control and one trial used separate empty profiles, the same pair, native report, sealed assets, Playwright 1.62.1, Node 24.22.3, Chromium 156.0.8078.79, default SwiftShader mode, LP_NUM_THREADS=2 and the published two-stop setting. The local Playwright version differs from the published #560 B version 1.64.1. This is an isolated engineering comparison. No release-stage or catalog authority is claimed.

| Seconds | Stock | Patch | Stock minus patch |
|---|---:|---:|---:|
| Counter arrival through first staffed screenshot | 56.9 | 58.1 | −1.2 |
| Paid segment | 41.9 | 27.5 | 14.4 |
| Refill segment | 49.1 | 52.5 | −3.4 |
| **Counter arrival through refill** | **147.9** | **138.1** | **9.8** |
| Settings Save segment | 13.9 | 14.5 | −0.6 |
| Cold segment through closure | 29.0 | 39.2 | −10.2 |
| **Whole reported job** | **275.5** | **269.4** | **6.1** |

The first staffed observation to departure fell from 52.801 to 39.568 seconds. The actual next trip and bake took 34.199 and 35.998 seconds. The measured saving is in the time spent serving the customer. The one-pair result includes unrelated startup and cold variance. It cannot establish a guaranteed speedup. Both runs had a camera-selection gap in the runner's incidental front witness. The local receipts verify the functional job only. They confer no exterior credit or iPhone result. The two published full reviews independently retained their original visual pins.

Both runs committed Buy 120, Sell 80, Buy 120, then one new Bread lot. Wallet 840, funds 1160, shelf 1, held Bread 1, supply cycle 2. Both recovered the exact respective saved ledger and workday on a fresh browser start after origin shutdown, with zero GL errors. The existing closed-audit exporter ran after closure.

## Reproduction

Use Bash with Node 24 from the game checkout. Keep two checkouts pinned at the base. Apply the patch only to the trial checkout. The small handoff includes measurements, full verifier receipts and tests. The optional raw archive holds only the second-site control and trial reports, closed visit audits, ledgers, workdays and eight screenshots per run. No profile or first-site assets are included. The archived native, pair and review bundles must be available from development.

```bash
D=/absolute/path/to/WorkdayB
BASE=/absolute/path/to/untouched-checkout
RUNS=/absolute/path/to/WorkdayB-evidence
(cd "$D" && sha256sum -c SHA256SUMS)
git apply --check "$D/workday.patch"
git apply "$D/workday.patch"
node --test tests/civ-{bakery-economy,ordinary-citizen-frame-clock,workday-save-position,unloaded-workday}.test.mjs
node --test "$D/controls.test.mjs"
bash "$D/replay.sh" "$BASE" "$RUNS"
```

The last command compares both stock verifier outputs byte for byte, regenerates timing tables and runs all 20 evidence tests without browser launches. With only the small ZIP, the eight archive controls and 44 stock tests run independently. The prior runner's control must be reviewed in its matching unmodified checkout. The patched verifier intentionally refuses a new, unpublished report claiming that old runner hash.

For an independent new second-site measurement, use a fresh output directory and the matching runner checkout. Do not rerun site A. These commands do not alter any published evidence.

```bash
d=docs/developer-checkpoints/evidence/2026-12-26/saffronflint-bakery-catalog-560/artifacts
native=$d/21f734c80cb6b71bd168ba37faa1e042bac7e8b62ba7ecad4130652c713c6932
pair=$d/136b0d98446ab540f5ece75f7ad6a6c6872504daa8a402a8232b656eef84dc33
seal=3b12ed32912d7eb6a758d36514b1a4d2170a1d4386cbe5368b762177c43011f3
out=/absolute/path/to/new-B-run
export LP_NUM_THREADS=2 CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium
node tests/civ-village-bakery-browser.mjs "$native" "$pair" "$seal" "$out" &&
node tools/civilization/export-closed-visit-audit.mjs "$out" &&
node tools/civilization/reviewed-village-bakery-job.mjs "$native" "$pair" "$out" nonblock-stage-assets.json
```
