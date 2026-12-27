# Prestige source-ready performance and independent delivery (qualification only)

## Why and scope

Hoarhollow #635 had the exact saved ledger/workday/owners back after 215.8s, then genuine cold service required 863.0449s of observations. At the cold counter, stock mob elapsed was 30.36s after ~883s monotonic browser time. The archived launcher requested SwiftShader. A precise renderer, visibility/focus, individual RAF timestamps and CPU contention were not archived. Do not invent those. The exact reduced fixture retains numeric boundaries and raw pins, and is not treated as live window samples. This patch does not change game clocks, worker behavior, resident masks, owner claims, health guards, trade, Save, or custody.

## Use in each next required remote material-workshop source

Use `tests/helpers/civ-prestige-performance-stall.mjs` from the isolated candidate checkout. Keep the currently approved runner bytes/proof policy explicit; this helper is not a new source qualification gate. In `tests/civ-material-workshop-browser.mjs`, wrap only the actual post-walk warm `serving(1)` and exact post-cold-owner/ledger/workday-check `restoredWork(savedCycle)` service waits. In the lane-specific material runner that also requires a genuine counter return after `restoredWork`, wrap the existing `serving(savedCycle)` separately. If the cold first observation already serves, no additional wait or role replay is induced. Wrap real refill service waits similarly. Actual stock predicates/timeouts remain unchanged.

```js
import {observePrestigeServiceWait} from './helpers/civ-prestige-performance-stall.mjs';
const perf = (tag, stockWait) => observePrestigeServiceWait({
  page, occupation, site: scope.site, phase: qualificationPhase,
  // Only call while genuine stock service is expected to advance; the helper
  // also observes hidden/menu/map/context-loss transitions. Do not run during Save.
  expectedActive: () => true,
  renderer: {headless: true, requestedAngle: 'swiftshader'}, // actual launch args; no invented GPU model
  onAlert: async alert => {
    console.log('PRESTIGE_PERFORMANCE_STALL ' + JSON.stringify(alert));
    await writeFile(out(tag + '-stall-alert.json'), JSON.stringify(alert, null, 2) + '\n', {flag:'wx'});
  },
  writeDiagnostic: d => writeFile(out(tag + '-performance.json'), JSON.stringify(d, null, 2) + '\n', {flag:'wx'}),
  onDiagnosticError: e => console.warn('PERFORMANCE_DIAGNOSTIC_UNAVAILABLE', String(e))
}, stockWait);

// Existing stock runner, at its existing call sites, after real customer pose:
report.warm = {serving: await perf('warm-first-service', () => serving(1)), startedMs: custody.data.launches[0].startedMs};
const again = await perf('cold-restored-role', () => restoredWork(report.saved.cycle));
// In the remote runner which already requires this extra genuine cold gate:
report.coldServing = await perf('cold-service-return', () => serving(report.saved.cycle));
```

Use the exact actual launch metadata, including CDP `SystemInfo.getInfo` renderer only if the host exposes it; a missing renderer field remains unknown. Do not query new contexts or consume GL error flags. The observer reads `mobStatus().elapsed`, existing canvas `renderedFrames`, existing worker and trade eligibility; records visible/focus, game menu/map state, RAF samples, time origin and UTC. No player, worker or engine mutation. Keep existing real health authority and all successful-source verification. It does not stop the lane or adjust timeout itself. Two consecutive fully active 8-second observation windows, each >=5 samples, clock ratio <0.10 and rendered fps <2 or median RAF gap >=500ms, generate a diagnostic-only alert once. No added idle wait; monitor runs alongside actual stock wait and closes when it resolves. Monitoring is bounded to at most four observed windows; on sample timeout (3s) it stops with diagnostics rather than assuming a render stall. Root can promptly decide whether to park/reroute a genuinely degraded lane, preserving proof and raw partial evidence; no automatic rerun or weakened gate. A paused, hidden, not-ready, restarted or incomplete window is not evidence of an active clock stall. Root may choose a hardware-capable isolated environment only after actual capability is observed.

## Independent source delivery

In remote craft-pair *separate profile* launchers, retain each source's own close/stock verification path and its own report and ZIP. After the per-source run has truly closed both profiles, stopped the origin, passed the unchanged role proof verifier and generated its actual `job-ready-receipt.json`, immediately create the handoff independently of any other process:

```js
import {independentSourceHandoff} from './helpers/civ-prestige-independent-source-handoff.mjs';
// Stock verifier has already passed; its proof must still be independently validated by root.
const proofDone = Date.now();
const files = {/* Buffer values from exact original artifacts, not reconstructed JSON */};
const handoff = independentSourceHandoff({files, source: canonicalId, sourceVersion,
  scope, batchId: laneAssignmentId, sourceProofCompletedAtMs: proofDone,
  packagedAtMs: Date.now(), peerStatus: 'running', profileMode: 'independent'});
// Write handoff.json, archive all exact raw artifacts including diagnostic sidecars,
// role verification receipt and original PNGs, verify ZIP/member hashes, then notify root
// with source ID, archive SHA256, raw report SHA256 and actual sourceProofCompletedUTC now.
// Do not wait for the peer to finish, and do not claim admitted/cataloged.
```

Required original Buffer names: `report.json`, `job-ready-receipt.json`, `native.json`, `pair.json`, `private-manifest.json`, `ledger.json`, `workday.json`, `cold-ledger.json`, `cold-workday.json`, `cold-audit.json`. Add genuine images, raw review/proof pins and diagnostics to this map; source-specific filenames can be mapped without altering bytes, but retain originals in the zip. The handoff cryptographically binds the exact verification receipt, source, scope, pair, native, manifest, saved/cold ledger+workday and closed custody. It is **candidate-only**, never raises approved count, and defaults direct visual review pending. `peerStatus` is descriptive and cannot gate source delivery. Root must still directly review actual visual evidence, independently verify role/native proof, current ownership and stock writer conditions. Completion UTC for fresh runs is recorded after successful per-source verifier (separate from `coldCustodyClosedUTC` and actual `sourceWallSeconds`).

For the shared-profile `tests/civ-material-workshop-cohort-cached-browser.mjs`, `rr.coldVerified` and `rr.finalCompletionSeconds` (per role) are useful provisional timings only until common custody closes. Do **not** emit an independent closed-source handoff from that provisional loop. After common cold close and independently accepted role verifier, deliver each role-specific evidence immediately with shared custody explicitly marked by its existing cohort proof contract, not this independent-profile helper. Prefer independently isolated source runs when avoiding one source waiting behind another is essential. Existing official rows/metrics are unchanged.

## Verification

`node --test tests/prestige-performance-stall.test.mjs tests/prestige-independent-source-handoff.test.mjs` uses reduced exact archival source pins and synthetic controls, not browser replay. A separate private check on both actual #631 remote archives verified the new handoff binding without rerunning either source. Their original run completion (derived from original monotonic report wall duration and custody start) was 11:01:50.286Z Glazestead and 11:36:17.886Z Hoarhollow. External packaging/stock verifier timing was not recorded; do not infer it.