# Slatecrust duty watchdog

Use one patch in a local qualification checkout. Both were checked with git apply. Neither changes gameplay, camera selection, the closed-audit exporter, installation or the seal.

| Starting point | Apply |
|---|---|
| development b173b53e84e4ecca07b881b0a9571a2eaa589de5 | watchdog.patch |
| The same launcher with the original WorkdayB patch already applied | after-WorkdayB.patch |

The standalone patch carries the same six exact report hash pins as WorkdayB for the old runner digest. This preserves existing proof verification when the launcher changes. The incremental patch leaves that check alone. If Root has separate launcher edits, merge the runner hunks around those edits and keep its existing camera and audit work.

## What happens on a failed visit

The old away wait looked for the worker's next grounded cycle. A customer returned to spawn could no longer witness that cycle. Restored HP alone cannot establish continuity. The new observer tracks both the stock health stream and transient recovery messages, including the two messages the game can post in a single tick. Each duty sample checks the customer before the worker, including on the sample that reaches the target cycle.

A hit, recovery, lost lease, required tile departure, wrong worker or incompatible cycle ends qualification. Before departure the existing hostile proximity screen can decline the authored path. The normal walk helper releases forward input on a recorded incident. No healing, re-entry following injury, simulation changes or position correction are provided.

During first shift, paid, restock and cold worker waits a Node clock bounds each browser read to 12 s and emits progress about every 5 s under responsive polling. The original outer deadlines remain. Continuous dormancy or unavailability gets 15 s. Travel needs forward movement along the mounted route within 30 s. Stationary duty gets 75 s, allowing for a measured 40.401 s oven pause. Thresholds are conservative qualification choices and can reject an unusually slow healthy site. They never credit work. The trace must show the counter, return, oven, renewed trip and staffed counter in order before Save. All existing paid receipts, stock changes, Save and stopped-origin checks remain.

The runner writes duty-refusal.json, marks the report unverified and exits nonzero. The decision fresh-candidate-required and reusable false tell the parent to quarantine that attempt, select another independently valid native pair under the same source, and launch the full B job in a new output directory and profile. Never resume the paid ledger or count any part of that visit. Candidate selection stays with Root. The exact prior first-site proof stays in place.

## What was measured

Root reported seed 27051, region [-1, 0], origin [-433, 13, 237], first shift at 134 s, all three paid trades by 150.7 s, 900 s away timeout and 1,053.5 s total. The terminal fields are in measurements/root-terminal.json. There is no recorded encounter time, so subtracting 900 s from this attempt would overstate what we know.

- The exact partial terminal input refused on the first read. In the Chromium negative control the respawn status was replaced immediately and HP was 100. The tracker still refused in 58 ms. With only persistent dormancy and a customer on the correct tile, it refused after 15.050 s of measured inactivity. Browser and service fields beyond Root's supplied data are control inputs.
- Chromium ran the stock combat session on the test arena. The first real goblin hit reduced HP from 100 to 93 and the actual page handle caught the loss. An independent real-time Node run caught the hit at 895 ms and zero HP at 25.151 s. Combat continued to zero solely in the isolated component test.
- In a separate real-time worker control, the stock MobEngine ran the stock baker on all 45 translated Slatecrust waypoints over a flat collision fixture. It started at cycle zero and reached the counter on cycle one at 82.114 s. On the second return we deliberately withheld residency for mesh -26,16. The engine put the actor into dormancy at [-409.664, 15, 260.500], about 0.061 block from the reported position. At 113.945 s the watchdog refused after 15.008 s dormant. The valid route position and cycle one stayed unchanged. Only the worker motion was live in this test. The controlled loss demonstrates a mechanism and cannot establish why residency changed on Root’s machine.
- The checked-in seed 19 movement trace contains 692 records. Tests replay the movement windows using their original timestamps, with separate controls for live-only fields. All five missing-leg variants refuse. Read-only review reproduced the archived site receipt byte-for-byte. No prior installed job was repeated.
- 68 tests passed on a clean application of the standalone patch. The incremental variant passed the same 15 focused duty and survival tests. These counts overlap.

The controls provide no installed B result, no phone qualification and no actual end-to-end savings estimate.

## Reproduce from the repository root

Set KIT to the extracted SlateWatch directory. Choose the appropriate patch in PATCH. Use the repo's existing Node, Chromium and Playwright environment.

```sh
git apply --check "$KIT/$PATCH"
git apply "$KIT/$PATCH"
node --check tests/civ-village-bakery-browser.mjs
node --test tests/bakery-duty-watch.test.mjs tests/prestige-shop-survival.test.mjs tests/prestige-workday-observer.test.mjs tests/civ-ordinary-citizen-frame-clock.test.mjs tests/civ-bakery-economy.test.mjs tests/civ-workday-save-position.test.mjs
node "$KIT/browser-refusals.mjs"
node "$KIT/stock-combat.mjs"
node "$KIT/route-loss.mjs"
```

The browser probe prints heartbeat lines before its JSON. The stock route probe prints transition diagnostics on stderr. The tests read the archived Slatecrust report and the Flintstar fixture from docs. Leave those two evidence directories in a sparse checkout.
