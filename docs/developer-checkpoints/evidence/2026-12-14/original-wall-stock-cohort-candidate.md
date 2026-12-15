# Stock installed cohort for original grouped City gates

The prior native batch verified 304 original groups across 38 sources and four rotations on controlled ground. The stock installed v1212 check independently verified the two six-panel groups of the original Duneclasp wall in its authored v45 City. At v1257, the ordinary catalog carries 45 wall source records and its matching production approval packet has zero wall approvals. The remaining cohort needs actual generated City placements and the exact ordinary City catalog binding. [304 group checks](all-original-wall-grouped-operations-native.json.gz) · [Exact Duneclasp stock and cold check](original-duneclasp-v1212-stock-grouped-gates.json)

Start with the smallest two original wall footprints. They offer four rotations each in the native evidence. Use whichever rotations and independent City sites actually pass ordinary terrain, construction and approved catalog checks. Copperhall's nine Desert walls returned zero strict bearing candidates in 44,388 poses. Sunford's nine returned zero in 338,724 poses. A new exact passing stage on eligible ground is required before the installed candidate can run there. [Copperhall refusal](original-copperhall-nine-desert-walls-v1232-native.json) · [Sunford refusal](original-sunford-nine-desert-walls-current-terrain-screen.json.gz)

The exact v120 City survey added one authenticated Desert small wall on seed 1467945716, district 0 at region `[3,-1]`. The retained native City stage has two original plots and 91 pavers. It carries an unedited terrain and Pack 2 before-image. The preflight rejected an initial scope mismatch with the separate Ochrehollow Village stage archive. On the verified City terrain, the wall returned 4,502 nonflat bearings and 430 missing, wet, or different-biome surfaces across 4,932 poses. None reached the wall, road access or gate placement checks. The source-specific scan took 8.777 seconds wall time, including 1.939 seconds in the survey. [Signed City screen and replay command](original-desert-small-wall-v120-signed-city-natural-screen.json)

| Original source | Footprint | Frozen version |
| --- | --- | --- |
| `r3:city-wall:temperate:small:1` | 83 × 73 | `66558651882713734bc65a2e9f3caf9ac51a8112fa98cb23f1dc5a840d943278` |
| `r3:city-wall:desert:small:1` | 113 × 57 | `5930b81dcf743585745aa9bbea2287bf6dd46bc21b43109570580efa5ced96a5` |

## Bound on current terrain preparation

The Desert screen requires level bearing, at most one remaining footing block per contact and at most 1,976 foundation and preparation cells combined. Let `M` be the highest valid natural contact. A wall base at or below `M` needs a cut within the footprint. The current entrance cut owner accepts cuts only outside the plot. At `M + 1`, raising a low contact consumes its last checked footing, which the fill owner refuses. At `M + 2` or higher, all 1,976 contacts charge at least one foundation cell and any lower contact adds at least one preparation cell. The lowest possible charge of 1,977 exceeds the existing limit before the separate six-fill cap matters. Missing or wet contacts fail the preparation reader before it can propose a fill. The result rules out the signed screen's sampled poses under the current preparation owners. [Footing owner](../../../../src/civilization/settlement-footing-fills.mjs) · [Exterior cut owner](../../../../src/civilization/settlement-entrance-cuts.mjs) · [Combined placement writer](../../../../src/civilization/settlement-materializer.mjs)

The controlled replay used the exact original contacts of both shortlist walls and all four rotations. A single artificially lowered contact reproduced the need for an inside cut, the last-footing refusal and the minimum raised cost at the respective base levels. Flat controls returned zero fills. An absent contact and a proposed cut inside the wall bounds also refused. The first replay attempt exited because its controlled reader omitted the cave protection port. With that port present, the replay completed in 1.039 seconds without regenerating the signed terrain. It did not mount either wall. The existing footing and entrance-cut suites passed all seven tests.

| Original | Exact contacts | Lowest raised cost with one low contact | Scope |
| --- | ---: | ---: | --- |
| Desert small :1 | 1,976 | 1,977 | Smallest Desert wall footprint. The sampled signed district has no eligible pose. |
| Temperate small :1 | 1,804 | 1,805 | Smallest area among all 45 original walls. The same receiving comparison requires naturally level ground. Ordinary Temperate City support and an exact catalog binding are still pending. |

An exterior terrace could change an approach after the wall fits its footprint. An in-footprint terrace would require checked terrain authorization through the existing placement transaction, with the same foundation, protection and placement gates. The 4,502 unequal observations lack complete contact heights, so they cannot bound a separate in-footprint cut proposal. No new terrain search was required to decide the current owner. The existing one-source survey ran in 8.777 seconds on this fixture. Elapsed time on different terrain remains unmeasured.

## Installed case inputs

For each grounded case, use one native City stage-pair artifact and record its compressed-file SHA-256. The manifest uses one installed release ID and a `cases` array. Each case provides `id`, `canonicalId`, `sourceVersion`, `turns`, settlement `name`, relative `stage` path, `stageSha256` and `gates`. The artifact provides the exact `placement` and `paving` records. The legacy `paved` field is also supported. Each gate follows the original opening order and supplies `close` and `open` with `from` and `aim` world points. Use two different panels. Supply `lanes` as pairs of grounded world points. Each pair crosses the opening along the same lane from its lower axis coordinate to its higher coordinate. Use the exact native physical feet height, including an authored half-block where present.

From a clean checkout, use the existing pinned Builder checkout at `adcdef7351e4c18a0129c50624cad4f7889e828b`. Run preflight without a browser. The checked-in control manifest exercises three initial refusals on a real unmodified City stage artifact. Expect exit 1 with the three independent failure reasons for stage digest, absent wall and frozen source identity. The first local command failed to create an input because Windows PowerShell lacked the requested encoding switch. Using UTF-8 without a BOM, the three intended controls completed and no browser was started.

```text
node tests/civ-original-wall-gate-browser.mjs BUILDER docs/developer-checkpoints/evidence/2026-12-14/original-wall-stock-cohort-preflight-controls.json NEW-REPORT.json --preflight
```

For an eligible manifest, preflight checks the exact Builder payload, independent City identity, placement and paving continuity, authoritative transformed group cells, open panel states and one witness per original floor lane. Then use the assigned installed lane and the existing Playwright 1.58.2 setup. Set `VEILREACH_ORIGIN` to the immutable private localhost preview, `NODE_PATH` to Playwright's dependency directory if needed and `CHROMIUM_EXECUTABLE_PATH` to the assigned Chromium executable. An optional `MW_BUILDER_GEOMETRY_CACHE` points at the existing verified source cache. Output is one incremental JSON report written to a fresh path. Every case runs in a separate context and reports its own initial failure.

```text
node tests/civ-original-wall-gate-browser.mjs BUILDER ELIGIBLE-COHORT.json NEW-REPORT.json
```

The installed runner checks the real City catalog and worker before restoring the exact native receipt pair in the test profile. It uses the installed 844 × 390 mobile viewport and Economy preset, stock Place and real grounded walking in both directions on each lane. Each closed and reopened group has an independent offline worker reload, exact group-only Pack 2 primary, journal and prior-good checks, unaffected construction owners, and the two original receipts. This candidate has syntax and native refusal verification only. No positive ordinary wall stage or installed cohort execution is yet recorded. Production admission, stock-spawn approach, visual acceptance and physical iPhone performance remain separate requirements.
