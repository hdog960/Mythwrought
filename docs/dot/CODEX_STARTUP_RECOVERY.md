# Codex PowerShell startup and recovery — MSI Windows

**Established December 15, 2026.** Companion to [Constitution](DEVELOPMENT_CONSTITUTION.md) and [Dot operating manual](DOT_OPERATING_MANUAL.md). Follow the live [CROSS_CODEX_CONTINUITY.md](https://github.com/hdog960/Mythwrought/blob/dev/business/mythwrought-alpha-civilization-20261203/docs/CROSS_CODEX_CONTINUITY.md), especially controlled restart, recovery and shared tools. This guide is a recipe, not evidence that Dot has desktop or terminal access. The local paths, Codex thread UUID, effective settings, authentication and running processes must be discovered on the MSI; never invent them. Do not publish private session files, command history, auth tokens, local paths or credentials.

## A. First inspect, then act

1. Use the creator-authorized connected MSI Windows environment and available supported Dot/Codex control surface. Check host reachable, authorized device access, and terminal interaction. If not available, report the exact missing permission/device requirement and give the minimal manual action. Do not assume an online PC or a new Codex task equals resumed local CLI.
2. Locate the existing PowerShell/Windows Terminal Alpha session and original canonical worktree from the visible session, approved workspace, existing task metadata or local repository information. Look for already-running Codex/Node/browser jobs and their ownership. Do not launch another primary developer while the existing one is active. Do not terminate processes or switch accounts simply to refresh status.
3. Read the four onboarding docs from their documentation ref; use **the live canonical branch** to resolve active state. Last observed when preparing this manual: published HEAD `39bcd9185b3d6b9e085813ba98094f957b9563c3`, sequence 1305, code HEAD `b2f9bb6eaf3e4e98ac5ccb6a18b8d0fa27d29618`, staged v1278, sole Personal session `personal-20261214-alpha-takeover-01`. These are diagnostic anchors, not a fixed launch target; never roll back to them. Draft PR #564. Current game remains a development candidate.
4. Once in the verified canonical directory, use safe read-only preflight (the worktree variable below must be set to the actual discovered path):
```powershell
Set-Location -LiteralPath $CanonicalWorktree
Get-Command git,node,codex | Select-Object Name,Source
git remote -v
git branch --show-current
git status --short
git rev-parse HEAD
git ls-remote origin refs/heads/dev/business/mythwrought-alpha-civilization-20261203
node --version
codex --version
codex --help
node tools/devkit/continuity.mjs status
```
Compare local changes and exact remote state, active operator/session, checkpoint `head` (attested code) vs outer published `head` (can include checkpoints), recovery refs, in-flight tests and next command. Verify both GitHub and Codex access with approved providers and supported status operations (check local CLI help first); don't print authentication data. Never reset, stash, clean, overwrite uncommitted work, pull/rebase a dirty or diverged checkout automatically. Preserve local changes and coordinate with the existing writer. Fetch/read evidence without mutating its worktree if needed. Fast-forward only after proving safe under the same owner and current remote HEAD.

## B. Determine the action — do not start twice

| Observed state | Required action |
|---|---|
| Same authorized Alpha CLI thread is working | Leave it running. Observe real progress, recover active tasks and gate state via supported tools; send instructions only if necessary and at a safe boundary. |
| Same thread is idle/paused, lease valid, no competing writer | Interact with existing terminal/session, or resume the exact existing local Codex thread. Ask it to continue the current recorded next action, not re-onboard from an old checkpoint. |
| Same thread needs a controlled restart | First obtain confirmation of stopped canonical writes and latest verified/preserved checkpoint; let running gates finish or record their precise state. Reopen the exact same thread in a fresh client; retain the recorded writer session. |
| Thread cannot be resumed or local history unavailable | State the specific limitation. Do not silently open an unrelated primary session; a replacement must use existing leased transfer or creator-authorized exact-HEAD recovery once old writes have ceased. |
| Usage exhausted, account different, owner ambiguous, active competing writer | Record precise status and preserve recoverable state. Alert creator. No automatic login/account switch, paid escalation or lease takeover. |

The documented local CLI resume form (verify installed CLI support with its help) is:
```powershell
# Only after discovering the real worktree and original thread ID through supported local UI/history:
codex --no-daemon -C $CanonicalWorktree resume $ExistingCodexThreadId
```
Use the same authorized Personal sign-in, same local thread history and existing Mythwrought session ID. A Codex thread ID and a continuity writer session ID are different. Do not use an unrestricted "last session" guess or pass a made-up ID. Model, reasoning effort, fast/speed mode and approval/sandbox permissions: inspect the existing working session and effective CLI configuration, preserve them; the onboarding did not authorize changes. If settings cannot be determined, say so and request only the missing decision rather than silently substituting a model or raising reasoning/usage. Do not bypass trust/approval controls.

## C. Subdeveloper configuration and real capacity

Repository configuration verified at onboarding in [canonical .codex/config.toml](https://github.com/hdog960/Mythwrought/blob/dev/business/mythwrought-alpha-civilization-20261203/.codex/config.toml):
```toml
[agents]
max_concurrent_threads_per_session = 7
```
The project layer participates only under Codex's existing trust policy. The earlier Windows Personal session resolved seven through the **user configuration** with project trust unchanged; current live user layer and overrides are not remotely verified. Inspect safe config keys, not entire files with potential secrets. Use the documented local app-server `config/read` for the actual checkout to verify resolved value and layer, using installed supported interfaces or have Codex report it. Preserve unrelated settings. If repo config is untrusted and a change to the single user-layer key is needed, follow the creator's existing seven-helper authorization and normal trust/permissions; keep a local safe backup, no credentials in reports. Do not duplicate TOML tables or change security/model/usage settings.

Configuration is NOT evidence of simultaneous agents. The prior controlled continuation recorded seven helpers simultaneously plus lead; other runs showed a four-total enforced cap. Latest recorded trial at checkpoint 1305 is lead plus selectively active five helpers; instantaneous active count must be observed, not assumed. Keep configured maximum seven helpers (eight developers including lead) but begin/restore the measured six-developer trial when appropriate. Have the lead inspect real supported subagent management, report each actual agent's task/state/exclusive scope and output, use seven real independent jobs to test higher capacity only when ready and host headroom warrants. Don't spawn dummy agents, idle placeholders, unnecessary duplicate jobs or seven separate top-level sessions. If the enforced cap is smaller, work within it and note why. Don't change quota or account without creator authorization.

| Preferred lane | Assignment boundary (reconcile live work first) |
| --- | --- |
| Lead | Canonical owner; engineering and integration, exact admission/qualification, checkpoint publication |
| CIV helper 1 | Exact renderer/section/GPU/collision compatibility |
| CIV helper 2 | Construction logical/storage/resident bounds and transaction/downgrade recovery |
| CIV helper 3 | Frozen catalog reconciliation, compatible cohort/per-version missing checks |
| CIV helper 4 | Ordinary settlement terrain, layout, native routes and strict services |
| Rotating helper 5 | Independent high-priority UNI/Duplicative RPG, World Ascension/Dungeon, Aetherwilds, Frontier or qualification |
| Optional helpers 6–7 | Other non-overlapping work only when dependencies, real capacity and measurable throughput support it |

Pin jobs to exact live base, isolated checkout/file list, dedicated fixtures/saves/reports/profiles/ports, executable gate, and expected handoff. Reclaim freed seats for real independent work; integrate verified changes solely through lead. Distinguish active, queued, done-awaiting-review, integrated, and blocked. No numerical count for agents merely loaded/configured. Record available slots, actual simultaneous high-water, unused-capacity reason, CPU/RAM, results, overhead. Windows host historically had 16 logical processors and ~15.7 GiB RAM; inspect actual resources. Keep <=2 installed Chromium lanes and reduce/schedule heavy work when pressured. Separate native workers from installed lanes; performance A/B comparisons need a quiet comparable window. Never terminate unrelated host processes to obtain capacity.

## D. Existing tools / recreation only when needed

If the original checkout is truly absent, first check for recoverable local work and creator-authorized device/account access. The repository's portable clean checkout is:
```powershell
git clone -c core.autocrlf=false --branch dev/business/mythwrought-alpha-civilization-20261203 --single-branch https://github.com/hdog960/Mythwrought.git mythwrought
Set-Location mythwrought
node tools/devkit/continuity.mjs status
```
Clone to a new directory, not over existing work. Use Git, Node 24+, pinned Playwright 1.58.2 and pngjs 7.0.0; existing authorized local Chromium via CHROMIUM_EXECUTABLE_PATH or Playwright's Chromium, Python 3 when tools need it, esbuild 0.27.2 only for existing packaging commands that require it. Check existing usable dependencies first. On a fresh or changed setup only, follow shared tool setup and run affected checks (manifest and continuity representative rehearsal):
```powershell
node scripts/ci/build-stage-cache-manifest.mjs --check
node --test tests/cross-codex-continuity.test.mjs
```
When dependencies need restoration, use the documented external-to-checkout dependency directory, set NODE_PATH and use its playwright.cmd. Do not alter package/source or line endings. Use short unique temporary Chromium profiles, immutable materialized stages, distinct loopback ports and outputs; no real personal saves. Obtain source pins via existing handoff, notably clean detached Builder `adcdef7351e4c18a0129c50624cad4f7889e828b`. Existing devkit, cohort and installed runners are preferred over replacement tooling. Verify only changed/missing access; don't run whole suites as part of Dot bootstrap.

## E. Resume the work and preserve the lease

Read live next task in `docs/developer-checkpoints/world-ascension.json`, current handoff and applicable UNVERIFIED recovery. Use exact native/installed fixtures and source report, not stale local ports or process assumptions. At onboarding the latest checkpoint described Cloudwell, certified original Pack 3 Forest roof stock read/Mine/cold, Duplicative chapter 5 continuation and Sunbarter two-worker identity; Recorder encoding remained failed. These are history, not orders to repeat completed work. Verify newer head and real in-flight results before assigning.

Lead publishes tested milestone through:
```powershell
node tools/devkit/continuity.mjs checkpoint --session SESSION_ID --expected LAST_REMOTE_HEAD --record milestone.json
node tools/devkit/continuity.mjs status
```
Placeholders must be resolved from live record. The lead, not Dot, prepares/commits implementation and valid milestone JSON. Never modify the owner record by hand or bypass exact lease. If interrupted, follow documented recovery snapshot and explicit release/claim/recover protocol; old ownership never expires automatically. Dot can help assemble status and prompt but not grant itself lease. If the creator requests a Business transfer, have Personal stop safely/publish/release and verify Business claims the recorded vacancy; interrupted owner recovery requires creator confirmation old writer stopped and exact-head authorization. Keep release approvals separate.

**Startup is successful only if** device/worktree/branch, actual remote lease, exact resumed thread or already-working session, effective settings, actual helper allocations (or specific cap), next implementation action and concrete evidence of activity are verified. Report unverified capabilities separately; leave a safe manual fallback rather than claiming a task is running when not observed.

## F. Bidirectional account handoff and configuration parity

The requirement is **equivalent operating behavior in Personal and Business**, not blindly copying private settings or claiming identical workspace capabilities. Use the same canonical branch, same current stage and portable tool configuration. On outgoing handoff, lead captures a compact sanitized operational manifest in its existing verified checkpoint/handoff (not a new separate recurring ledger): actual model, reasoning effort, speed mode if observable, supported CLI/client version; effective agent cap/layer and last verified actual simultaneous allocation; active/queued/completed helper scopes, pinned bases and reviewed or unverified outputs; installed lane limits, available host constraints; Git/Node/browser tooling versions, source/evidence pins, environment variable **names** and safe reconstruction commands, immutable stage/fixture identity, tests and exact pending attempts. Never include auth tokens, private environment variable values, user profile files or private browser data in GitHub. Use an authorized private channel for account-specific config if necessary. Reuse authenticated prior proofs; state Unknown instead of inferring settings.

**Outgoing lead (both directions):** when transfer is authorized, finish only the current short, safe slice if budget supports it. Do not start a new expensive unrelated journey or qualification just to produce a final green report. Integrate already verified helper work if safe, preserve incomplete work under the documented UNVERIFIED recovery mechanism, capture progress reports and exact resume recipes for local browser jobs, record pending checks, pause/finish only assigned helpers and local writer safely. Keep other owners' CI intact. Check remote persistence and record the exact next action and current operational manifest. Confirm old writer has ceased, then publish the authorized release:
```powershell
# Replace placeholders from live owner/HEAD; outgoing owner executes.
node tools/devkit/continuity.mjs release --session OUTGOING_SESSION --to business --expected CURRENT_REMOTE_HEAD
# For Business → Personal, use --to personal.
```
Read status and verify vacancy names the intended receiver. No stale release head may be used to claim. If cutoff prevents release, require creator confirmation/authorization and use existing recovery procedure; authority does not expire on its own.

**Incoming Business or Personal:** read all four Dot docs from `docs/dot-alpha-operations-20261215`, live Constitution sources, current PR #564 and lease/checkpoint/handoff. Confirm previous owner stopped and the verified vacancy names you; with respective account authenticated and clean authorized checkout, claim:
```powershell
# For Personal → Business:
node tools/devkit/continuity.mjs claim --operator business --session NEW_SESSION --expected VERIFIED_RELEASE_HEAD
# For Business → Personal, use --operator personal and its own new session ID.
node tools/devkit/continuity.mjs status
```
If not vacant, do not claim; use the exact-head recovery only when explicitly authorized and documented by creator. Match the outgoing operational manifest, verify 7 configured helpers where supported and the actual capability (not just config), restore lead + five useful isolated helpers as appropriate, with capacity for two more, and <=2 installed Chromium lanes. Same bounded resource discipline on a cloud host; use current observed resource limits. If Business cloud/browser supports fewer agents or lacks local PowerShell controls, report observed limitations and choose a supported same-account Codex execution surface if authorized; do not silently run a serial substitute, bypass workspace policy, or use Personal usage on Business's behalf. Continue available independent work. Prove first real qualified milestone/checkpoint and ability to recover it before calling the transfer verified. This is an actual continuation, not a separate elaborate onboarding or policy-only CI.

Dot reads both workspaces only via granted capabilities. If Personal Dot can safely inspect the already-signed-in Business browser on the MSI with creator and applicable workspace permission, establish that with a read-only check first and confirm visible account, current Alpha task, actual displayed usage and agent status if available. Do not access unrelated chats or credentials, link accounts, evade workspace restrictions, or presume ability to send commands/resume Business sessions. If unavailable, rely on canonical GitHub checkpoints, Business's actual status report and creator-provided usage. Never claim visual access, model settings, active agents or usage without evidence. Keep Business's operating capability independent of Dot.
