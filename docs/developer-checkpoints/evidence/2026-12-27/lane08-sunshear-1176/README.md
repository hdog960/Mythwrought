# Sunshear Crescent Reed Conservatory · one installed site

Start with [the typed receipt](site/receipt.json), [the original installed report](site/report.json) and [the full owner geometry](site/reservation.json). The receipt is a candidate for Root's independent review. No admission, pool credit or second site is claimed.

| Field | Value |
|---|---|
| Canonical game | 0d877b0578aabd1c469ed6a2ca013a1f2f1ad944 · 614 admissions · q1175 reported by Root |
| Alpha | r1:greenhouse:desert:small:004 |
| Source SHA-256 | bab1adf0685a91fc6bcbd509b0ad80bc95bf28ea1732d07893c5371f0802f632 |
| Placement contract SHA-256 | 36dee459aa7f66e569bfdfb886ac24a796f2e023cc1e7969bc922e96b4dd9bba |
| Sunford | Desert Town · 1417612859 [250,-195] · [192355,10,-149455] · 0 turns |
| Native pair SHA-256 | f3a9a358769ef043b8191f1dbfdc9eba6aeaf91435753f24ecda3dedcf12646f |
| Private manifest SHA-256 | 56e8c37c8d9d176a813e94cd403436db610c0f9da12ceb7a670389ad954e09e8 |
| Installed report SHA-256 | b2e72899705a9608a8aeb7cff40ae977a40ea2deac1f9d032bc8960e73d912b4 |
| Root reservation SHA-256 | 31acc859a44300b91e111086ace1a46780d038d9285d02a7e5a9ab292bab1507 |

## Observed in the installed game

The clerk followed the 36-point route and reached both original #172 worktables. Cycle 1 recorded an inspection at local [87,1,22] and a record at [60,1,12]. The visitor acknowledged the record once at world [192414,11,-149442]. The unchanged ledger contains placement and paving only. Normal Settings Save returned “World edits verified and saved”.

The server stopped and refused connections. A fresh offline Chromium process reopened the same closed profile through its service worker. The saved workday and ledger each match the initial cold bytes. The same worker ID, placement, handoff and owner banks were restored. Browser-local actor IDs differ between launches. Each camera sample tracks the live actor for that launch. The harness positions the visitor on verified walkable ground using the existing test controls. The stock simulation moves the clerk.

| Evidence | Original PNGs |
|---|---|
| Warm preflight | [Clear full clerk](site/warm-clerk-2.png) |
| Public service | [Offer](site/counter.png) · [Acknowledgement](site/confirmed.png) · [Settings](site/saved.png) |
| After cold restore | [Clerk presenting the record](site/cold-clerk-1.png) · [Clerk starting back](site/cold-clerk-2.png) |

All eight original PNGs are retained. Use the two wide cold views to judge visibility. The immediate close-up is tightly framed. The report includes before and after camera samples, worker identifiers, grounding, frame numbers and cache digests. The ZIP contains the closed History database and both Session files. The full closed profile stays in the original workspace. Its file index and the original timestamp check are recorded in checks/closed-profile.json. Archive extraction changes filesystem creation times.

## Scope and custody

* The prior native summary and intrinsic records retain their original #613 dates, dependencies and flags. The #614 tree contains the same native pair. The current role matches the intrinsic binding exactly. Three unrelated shop modules have changed since the earlier checks. The receipt verifies their prior digests against the historical commit and records their current digests.
* The historical proposal covers five road columns. The full record independently derives three paved cells, two endpoints and seven additional grounded public access columns. No extra paving was applied. The q1174 reservation digest came from Root. Its original reservation bytes and live queue were unavailable here. The geometry digest and reservation digest refer to different records.
* The private writer staged only this candidate from the frozen source. Its pre-run decision retains pending placeholders. The installed report and receipt contain the actual results. All 17,047 placements and seven #172 fixtures are original. The cached source bytes match the compressed geometry. The game renderer and role modules match #614. No economic or harvesting changes were made.
* The historical verifier pins older observation scripts. The included Sunshear extension checks this exact launcher, source, owner coverage, renderer, frame evidence and cache, retaining the common stock checks. The older verifier is included for comparison. The local result awaits independent acceptance.

## Read-only checks

Use Node 24 with a clean #614 game checkout and Git history including be6c9e21c9441481bcc7a52cbd68af9ee7e0b7e7. Set GAME to its absolute directory. From the extracted directory run the following checks. They open saved data with stock readers and do not launch gameplay. Staging and observation scripts are archived for provenance only.

```bash
set -euo pipefail
sha256sum -c SHA256SUMS
node --max-old-space-size=164 runners/sun1175-owner-check.mjs "$GAME" site | cmp - site/reservation.json
node runners/sun1175-verify.mjs site site/private-manifest.json "$GAME" | cmp - site/local-verification.json
node runners/sun1175-receipt.mjs "$GAME" site | cmp - site/receipt.json
```

The focused stock test output is in checks/tests.log. The local checks also reject the wrong source version, either altered station, the wrong floor, invalid camera or actor samples and changed report, pair or manifest digests.
