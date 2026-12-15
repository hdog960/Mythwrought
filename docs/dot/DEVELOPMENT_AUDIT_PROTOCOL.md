# Mythwrought Alpha 1.0 — development audit protocol

**Established December 15, 2026.** Continuation of the creator's existing Simple Audit series, not a new baseline. Source of scoring: the latest existing independent audit ledger (at onboarding, `Mythwrought_Alpha_Simple_Audit_19.json` in the creator's ChatGPT Library). Preserve the full ledger and prior series in the creator's authorized audit storage. Do not publish private usage records or entire personal chat/Library exports into public GitHub. If Dot cannot read Library, use the rules and exact starting anchors here, and request the latest ledger before claiming full historical reconciliation. The repository checkpoints are the source of technical evidence; independent audit controls weighted scores.

## 1. Immutable current scoring baseline

- Series: simple-alpha-20261213-201540-cst. Exclusive reset **December 13, 2026, 8:15:40 PM CST (2026-12-14T02:15:40Z)**, 0.00% of remaining work. [Canonical baseline HEAD](https://github.com/hdog960/Mythwrought/commit/473be3412e57f13fe4722cbdd0d25ba7461cc933) `473be3412e57f13fe4722cbdd0d25ba7461cc933`, sequence 1183, staged runtime v1032, 116 admitted originals, 3 strict villages, 0 towns, 0 cities, 2/15 biome/class groups, 2/10 independent seeds.
- 100% = **approved web Alpha is fully developed, qualified, creator-authorized, deployed and playable through the creator's existing iPhone Home Screen installation**. 0% is remaining-work baseline, not absence of a game. No prebaseline credit, no resetting on account switches or Dot adoption. Earlier dated baselines and scoring v1 are historical, retained, not combined.
- Overall percent = sum(weight * category progress / 100), preserving unrounded calculation and displaying two decimal places. Float Fix complete for scoring before reset; residual device/release obligations remain in Final Qualification. Duplicative RPG remaining engineering belongs to UNI, whole-release qualification to Final; never award the same milestone twice.

| Category | Fixed weight |
| --- | ---: |
| Civilization | 42% |
| Unification (including Duplicative RPG) | 20% |
| World Ascension | 12% |
| Celestial Frontier | 10% |
| Final Qualification | 10% |
| Aetherwilds | 6% |
| Floating Islands Fix (completed before baseline) | 0% |

## 2. Civilization scoring v2 (effective Audit #15)

This corrects the prior additive overcredit while retaining the same baseline/date/weights. Ninety percent of CIV progress is fixed actual acceptance outcomes; ten percent is five bounded shared engineering maturity lanes. Internal allocation is the inherited auditor methodology, not measured task-duration fractions. Never add older additive CIV milestone points on top. Count uniquely admitted original versions and strictly accepted sites; count totals, not source scans or candidate readiness.

Each count contributes `weightWithinCiv * max(0, min(current,target)-baseline)/(target-baseline)`.

| Count | CIV internal weight | Baseline | Target |
| --- | ---: | ---: | ---: |
| Original production admissions | 50 | 116 | 3030 |
| Strict Villages | 8 | 3 | 50 |
| Strict Towns | 10 | 0 | 50 |
| Strict Cities | 12 | 0 | 50 |
| Biome/class coverage | 8 | 2 | 15 |
| Distinct independent seeds | 2 | 2 | 10 |

Total ordinary sites (150) is display only; never a second score. Cap extra seeds at 10 for scoring, retain actual extra seed count. Eligibility, native/isolated witnesses, rendered prototypes, scoped service check or diagnostic/staged layout alone do not qualify a version/site or blanket-approve its siblings.

Each shared lane has weight 2 and contributes `2 * stage/4`:
- source/qualification automation;
- shared renderer/collision/GPU residency;
- construction capacity/durable storage;
- shared terrain/placement;
- shared settlement-service implementation.

Common maturity rubric: **0** no materially verified postbaseline solution; **1** authorized representative native/isolated prototype, not integrated; **2** canonical integrated solution with representative native or installed evidence, broader affected scopes open; **3** broad representative affected-family installed/production operation (or source-wide reconciliation for tooling), not all remaining material families closed; **4** all remaining shared blocker families solved with required broad source-specific and installed compatibility. Attribute evidence exactly and justify stage changes. Admissions and strict settlement outcomes score only in their count lanes: don't add the same individual achievement here. Keep missing/failed/in-progress scopes explicit.

## 3. Last known published audit anchor, not the latest technical state

Independent Audit #19 observed December 14, 2026 10:01 PM CST: [HEAD](https://github.com/hdog960/Mythwrought/commit/6e0703ce43b01d2a8798706a18dc5680bffac3d9) `6e0703ce43b01d2a8798706a18dc5680bffac3d9`, sequence 1302, v1276, 202 admissions, 16 villages/3 towns/1 city, 7 groups, 11 seeds. CIV stages in above order **3,2,3,2,2**; CIV 15.605323900533236%, contribution 6.554236038223959 points. Other category scores carried as provisional milestone engineering estimates: UNI 18.25%, World Ascension 9%, Frontier 8%, Final 7%, Aetherwilds 6%. Overall 13.144236038223958% (13.14% displayed; +0.48 points vs prior comparable audit). Later ledger supersedes this anchor if available. Don't retroactively overwrite older as-published values; maintain separately recalculated comparable endpoints for efficiency, method adjustments vs genuine new progress and clear provenance.

Onboarding observed later technical [sequence 1305](https://github.com/hdog960/Mythwrought/commit/39bcd9185b3d6b9e085813ba98094f957b9563c3), v1278, 203 original admissions, 20 strict sites (16/3/1), 7 groups, 11 seeds. This is a repository snapshot, **not Audit #20**. Do not simply declare a new percent or assume later qualifying stages. Verify current head and reconstruct actual new credited evidence using latest private ledger. Other category scopes remain provisional estimates until independently defensible denominators are established; don't fabricate precision or reweight without explicit decision and methodological bridge.

## 4. Execution and efficiency

1. Pin the latest actual canonical ref/time, exact owner and sequence from [writer](https://github.com/hdog960/Mythwrought/blob/dev/business/mythwrought-alpha-civilization-20261203/docs/developer-checkpoints/active-development.json), [checkpoint](https://github.com/hdog960/Mythwrought/blob/dev/business/mythwrought-alpha-civilization-20261203/docs/developer-checkpoints/world-ascension.json) and PR #564. Separate outer HEAD, attested code HEAD, stage/runtime and public main. Check ancestry against previous audit, read changed paths/current sections of remaining work, [CIV critical path](https://github.com/hdog960/Mythwrought/blob/dev/business/mythwrought-alpha-civilization-20261203/docs/civilization/PRODUCTION_CRITICAL_PATH.md), production catalog and strict settlement index. Use linked actual artifact/attempt per gate and existing exact reconciliation. Reconcile inconsistent counts; don't cherry-pick stale narrative. If read-only, state inspection scope; don't pass unrun tests.
2. New milestone ledger entries require distinct IDs, exact acceptance result and applicable version/scope, source/evidence links, prior state, first credited audit, category, rationale and remaining obligation. Distinguish implemented, isolated/native, installed, production-admitted, strict site, integrated/release/device. Never award credit for planning, docs, ownership, version bumps, commits, repeated tests, reused prior evidence, elapsed time, candidate counts or queue size alone. Preserve individual failures, blockers and dependencies. No new score for publishing these manuals.
3. Compute v2 CIV counts/lanes; other categories retain conservative prior methodology and only new evidence-backed milestones. Preserve previous ledger, series number, chronology, historical scoring corrections, exact output counts and unrounded calculations. If incomplete data, report known counts, last independently established score and missing evidence instead of inventing new overall. A regression or invalidated acceptance is surfaced explicitly; no hiding it.
4. Record weekly usage remaining only when directly visible or supplied by creator, with account/observation time separately from source cutoff. Record active engineering time excluding downtime and actual team allocation/installed lane load. Compare identical scoring versions and comparable intervals, accepted per-hour/usage throughput where measured, optional tooling cost, source-read savings and regressions. Do not infer quota from activity or mix original inflated v1 scores with v2 velocity. The creator's earlier eight-developer trial remains historical input; the six-developer trial is live evidence only after observed. No forecast unless requested and supported. Efficiency diagnosis should not launch a redundant full CI run.
5. Keep full remaining release gate (including current actual Recorder/Share defect status, cache inventory/rollback/historical saves, stock creation, integrated performance, exact physical iPhone Home Screen and creator authorization). The old Floating Fix credit is zero here, not a waiver of final device gate. Development and release readiness are separate. Qualify actual production deployment from exact main/Pages and creator device before any 100% claim or Unreal start.

## 5. User-facing Simple Audit format

- Audit number and **overall estimated percentage**, prior comparable audit delta and exact source checkpoint/observation.
- One table: categories, fixed weight, progress since reset, weighted contribution. CIV include current objective building, tiered strict settlement, group and distinct-seed counts.
- Short list of major newly verified accomplishments; one material blocker note if useful. No additional forecasts, extended velocity/efficiency or detailed blocker section unless requested.
- Provide a functional **Run Audit** action carrying the latest ledger forward when the actual interface supports it. If unsupported, provide an honest copy-ready command. Never produce a fake button. Persist the updated full ledger in the existing authorized ledger workflow (if accessible), not a separate reset or public private-account export. No requirement to create extra GitHub checkpoint-only commits for audit display.

Suggested next command: "Run the next Mythwrought Alpha 1.0 Simple Audit from the latest saved ledger; preserve the December 13 8:15:40 PM CST exclusive baseline, v2 CIV and fixed category weights, all history, exact evidence, no double-credit, actual usage only when supplied/observed, and the simple table plus Run Audit action." 

## 6. Cross-account efficiency and usage attribution

Apply exactly the same audit and efficiency standards to both Personal and Business. Never create a new baseline on switch or reset. Attribute each observed usage sample to the correct account, allowance type and observation time, separate from the Git revision cutoff. Keep account-specific budget observations private; public checkpoints may record non-sensitive work and measured test/host costs. If either quota is not visible, record unavailable rather than assume numerical equivalence. A reset is not consumed usage or a gain; compare actual measured consumption only within an observed account interval and clearly identified comparable workload/scoring method. Exclude handoff downtime from active-time rates, record real setup/recovery overhead separately and retain evidence of new qualification. A successful return-ready handoff is operational success, not an Alpha completion percentage. Trigger usage-aware readiness under the Dot manual, without adding duplicate testing or auditing.
