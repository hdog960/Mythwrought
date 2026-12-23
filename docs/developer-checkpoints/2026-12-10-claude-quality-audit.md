# Mythwrought Alpha 1.0 quality audit

Business Codex independently reviewed the canonical CIV branch from the last pre-Claude Personal Codex checkpoint `9eaed0fde11afbea5a9e9e6d334aa6361e1a3743` through the outgoing release `f749f229b7a43cc3d14916505027aca18828d18a`. GitHub and local history agree on all 20 commits, with no subsequent Codex implementation in that comparison. The original recovery identifies the stopped Personal session. The release cleared its owner and named Business, and the leased claim published as `7878bc9d6f139477850827b8ce17b66860f635d8`. Main and the protected source refs matched the prior checkpoint pins. [GitHub range](https://github.com/hdog960/Mythwrought/compare/9eaed0fde11afbea5a9e9e6d334aa6361e1a3743...f749f229b7a43cc3d14916505027aca18828d18a) · [Development draft](https://github.com/hdog960/Mythwrought/pull/564)

## Reviewed changes

| Commits | Change and disposition |
| --- | --- |
| `e212d790c` | Original handcraft mints items through Artifice. Adventure debits a finite treasury against an exact craft receipt, separates the case of a committed craft from a missing payout, and replays the same funding claim. Preserved. Historical funding replay required repair. |
| `54502ec12`, `5cf79ccdc`, `4b78cf732`, `15197ea98` | The publican retains a schedule beyond resident terrain and stands down when an edit blocks the authored route. Returning to native simulation requires resident, clear and grounded space. Clearing the route reuses the citizen registration. Preserved. |
| `2b6f5c8eb` | The stock city inventory reads the same purse as commerce and funding. Preserved and extended to commerce offers with no craft recipe. |
| `70f86c61a`, `9f3aad1c0` | Paused route saves, stream-edge re-entry, collision revision checks and continued service at the original counter. Preserved. A failed collision read could poison the route cache for that revision. |
| `601a07012` | CIV15 keeps original GI2 caps and Adventure headroom. Preserved and advanced with compact committed-clear evidence. |

The other eleven commits recorded the recovery, nine checkpoints and the release. Reviewed all changed runtime modules, the versioned HTML and offline manifests, and the changed tests, evidence and handoff records. The changes preserve the existing world creation flow, physical terrain, renderer, actor and save owners. Claude introduced no geometry, assets, generator profiles or new settlement admissions. The city scenarios use the exact archived seed −88 settlement and disposable pricing and funding terms. [City fixture and historical evidence](ALPHA_MANUAL_HANDOFF.md)

## Corrections

- The new cutoff could reject an older committed payout when its craft preceded the offer. A focused test reproduces the receipt eligibility difference. Committed receipts now replay with the original adoption boundary. New payments and interrupted-payment discovery still require a post-offer craft.
- A collision read failure left the revision marked checked. The publican route cache records the revision after a complete scan and retries if the previous read failed.
- The purse was gated by a production recipe. A city merchant with a verified commerce offer now presents its purse and inventory even when crafting is unavailable.
- The stock Commerce dialog now uses the game's panel and button styling with 44-pixel minimum touch targets and a scrollable layout.
- Committed trade clears now reference the exact adjacent action revision. The shared receipt reader still accepts historical full-request clears and verifies the complete reserved action before accepting either form. No existing receipt is rewritten.
- The M5 offline harness used a stale hard-coded cache release. It now takes the expected release from the app and still checks the exact cached inventory and cold boot.

## Independent verification

- Node 24.22.3 passed all 260 selected v388 native checks and all 262 candidate checks. The candidate tests cover the historical funding boundary, failed route reads, both clear formats and mismatched receipt rejection. The v388 and v389 cache manifest checks each verified 780 source assets.
- Chromium 156.0.8078.79 reproduced the v378 stock commerce report exactly on v388, then verified v388 stock handcraft and interrupted payout recovery. Candidate Chromium verified one mixed old/new ledger, quote recovery, canonical stock changes, duplicate payout refusal and the Commerce panel lifecycle.
- At 844×390, Chromium touch emulation bought and sold with tap input and opened the no-crafting inventory with the exact 960-coin balance. The 44-pixel Commerce buttons and landscape panel were visually checked in the stock game. [Stock Commerce capture](evidence/2026-12-10/v389-stock-commerce-touch.png)
- The v388 installed Chromium upgrade rejected an incomplete package, cold-booted the previous shell offline, then upgraded the same installation. It retained 371 prior assets, verified 778 public candidate assets and reopened the exact historical Veilreach save offline.
- Chromium repeated that upgrade and rollback on v389. The Linux WebKit rehearsal reached the historical save, then timed out waiting for the original production service worker. It did not reach the v389 handover. [v389 installed Chromium](evidence/2026-12-10/v389-installed-chromium.json)
- Two v388 publican tests timed out independently. `--stock-counter-return` did not observe departure beyond the stream window within 240 seconds. `--stock-counter-leave` did not observe the first grounded return-home step within 60 seconds. Existing archived success remains evidence of those earlier runs. The current off-window transition reliability remains open.
- GitHub's v388 verification had thirteen failures. Five report Web Locks unavailable under the workflow's Node 22. Eight GPU-publisher and Veilreach harness failures also reproduced on the exact pre-Claude checkpoint under Node 24. The manual M5 offline job failed on the stale cache name. These results remain attached to the revision and workflows that produced them. [Verification run](https://github.com/hdog960/Mythwrought/actions/runs/47713492850) · [M5 offline run](https://github.com/hdog960/Mythwrought/actions/runs/47713493017)
- After the M5 cache fix, Chromium verified all 778 cached assets, disabled the network, rendered a cold offline game and discovered five new fog cells with real keyboard input. At 667×375 it ended 1.5 blocks from its start, below the existing five-block requirement. The full M5 gate remains open.

## Consolidated Alpha development resumed

CIV15's scale fixture closed 300 trades before the existing guard refused trade at 943 receipts and 1,094,574 serialized characters. The archived run reached 747 receipts at 1,095,608 characters using the same fixture terms. At the common 601-receipt sample the recorded aggregate reduced from 884,545 to 702,857 characters. The original receipt caps and 1,000,000-character headroom are still enforced. [Candidate scale run](evidence/2026-12-10/v389-economy-scale.json) · [Archived scale run](evidence/2026-12-06/v387-economy-scale.json)

For CIV1, the exact Builder source reproduced the unsigned 20-version seed-42 index and the three supplemental native proofs byte for byte. Chromium loaded the original index without geometry reads and streamed exact sources on request. The audit authenticated 111 archived captures. Three stock captures use earlier building positions. The v389 admission tool refuses those as evidence for the current poses and the browser harness recaptures them in the exact city. [CIV1 browser source replay](evidence/2026-12-10/v389-seed42-source-browser.json) · [Visual evidence provenance](evidence/2026-12-10/v389-seed42-visual-integrity.json)

The later v390 continuation records the longer Saffroncup service window, the exact replacement entrance captures and the scoped admission of the 20 seed-42 versions. [Current CIV checkpoint notes](../civilization/CONTINUATION.md#seed-42-civ1-catalog-review)

## Quality-parity verdict

The audited fixture passes the independently reproduced commerce, crafting and interrupted-payment recovery contracts. Full player-facing parity remains unqualified. The publican stays with an active customer. The unattended counter is staffed for roughly 5 seconds per 208-second cycle, and departure and return reliability needs further verification. Phone frame time and peak memory, physical controls, and the full integrated qualification matrix remain open. Ordinary procedural settlement activation and production catalog and economy admission need their original acceptance evidence. These gates remain part of the consolidated Alpha scope. [Roadmap and acceptance gates](../civilization/CIV_ROADMAP.md#8-mandatory-alpha-acceptance-gates)
