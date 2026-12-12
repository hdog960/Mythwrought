# Civilization checkpoint

Status is **in progress**. Development is on `dev/personal/alpha-civilization`. The canonical starting checkpoint was `d3b1a7d32885e4b9a9f0ddc2cfaf049ec815cd12` and its v525 implementation was `885d3472f1d9fa23b37b206bd0c339e86d1c61b8`. The last tested implementation commit for this report is `259901ed9a47f8f0a8a95b1a67cac91490528c76`. The checkpoint commit follows it. At the latest coordination boundary, the canonical branch was `90dd0147424d015d92daeb1d2476df91320e0a41`. UNI authenticated the Civilization requests, admitted seed −757, and published its v57 Frontier increment. The isolated personal branch had no published head or competing writer at intake.

## Builder catalog

The frozen Builder branch is `dev/business/unified-builder-geometry-20261202` at `adcdef7351e4c18a0129c50624cad4f7889e828b` with tree `37724a4ae58188243c8482dc97f36ba1cdc39b37`. Its catalog preserves 3,030 geometry versions and 45 types. The inherited source ledger contains 2,337 source-reported and 693 provisional classifications.

The original catalog loader and packed source loader authenticated 16 reviewed scopes with 136 placement approvals covering 72 distinct exact versions. The new v55 site reused six versions already reviewed in earlier scopes. The original Builder catalog has zero general production approvals. Another 2,958 exact versions lack a scoped review. The audit checked all 200 provisional fixture contracts and 35 original evidence-file digests directly from Git. Fifty fixture versions already have a regional review. The next receiving-terrain review queue has 150 current exact versions across all five biomes. No source repair, classification promotion or receipt widening was performed. [Catalog evidence](builder-coverage.json)

## Geography, placement, and infrastructure

The survey can now use the same original mountain fallback as the placement planner, including primary-site precedence. The inherited ten-seed v2 survey covers all 15 biome and class pairs and has 286 village, 79 town and 24 city *candidate sites*. Seven pairs had fewer than ten candidates. The current v55 audit covered 243 regions on seeds 27070, 27193 and 27206 with the same primary and fallback policy. It found 80 village, 14 town and four city candidates across nine biome/class pairs. All five biomes had villages. Only Temperate and Snow had town sites, and only Temperate and Enchanted Forest had city sites in these windows. The audit preserved each save and checked revocation after a world switch and a reverted edit. UNI subsequently admitted seed −757. Its 81-region v55 survey added 29 village, 11 town and one city candidates, including one Mountain town. The four v55 seeds now give 139 native candidates across ten biome/class pairs. [Historical v2 site counts](../../evidence/2026-12-04/civ-site-distribution.json) · [Initial v55 site report](v55-site-geography.json) · [Seed −757 report](v55-sites-seed-negative757.json)

The exact v52 medium walls were surveyed at five previously untested Snow and Enchanted Forest city centers. The search tested every block in each original 97 × 97 center window across four permitted rotations. Of 188,180 poses, zero reached the full placement planner. Each result retains the original wall source hash, one-cell maximum fill depth, zero-rise condition and exact refusal counts. A second search outside the original center window tested 26,784 new poses across Snow, Desert and Enchanted Forest. None met bearing and zero-rise requirements. On the v55 seed 27206 Enchanted Forest city at region `[-3,-1]`, the Mossarch circuit refused all 8,928 outer poses. Bearing refused 7,660 and the original zero-rise rule refused 1,268. The archived large Duneclasp placement remains its own evidence. [v52 center sweep](v52-wall-centers.json) · [v52 outer districts](v52-wall-outer-districts.json) · [v55 Mossarch wall](v55-mossarch-wall.json)

`prepareProceduralSettlementRegion` exposes the existing lease, catalog, building, paving and recovery path for a new region. The procedural policy reserves essential functions before infill and rejects a draft that lacks that composition. It retains the original size weights, count ranges, geographic authorization and house-only repetition rule. It returns a biome- and class-based display name derived from the existing site ID. After paving, it walks both directions on the native draft including its real construction overlays. Archived reviewed generation still uses its exact historic inputs and receipts.

The new v55 seed 27206 desert site `[-1,-3]` staged four original houses, a butcher and a temple. The first butcher pose blocked the native player approach. Entrance preflight refused that pose and found a valid pose two blocks west without altering the original blueprint or accepting weaker ground support. The native replay verified all six buildings, five bidirectional road links, 293 paving cells and exact owner readback. The source world and its save were preserved. Chromium entered all six buildings and cold-recovered the unchanged save, six construction identities and both placement/paving receipts at revisions 1 and 2. The original bounded catalog reproduced both stages, and the stock regional writer independently recovered an interrupted paving stage while keeping an unrelated save exact. The exact site-scoped approval package adds 83,560 compressed bytes, reusing the original six geometry files. Ordinary-world activation and general qualification remain open. [Native report](v55-desert-native.json) · [Chromium entrances](v55-desert-browser.json) · [Bounded lease](v55-desert-catalog-lease.json) · [Stock regional writer](v55-desert-stock-reviewed.json) · [Scoped review](v55-desert-review-record.json) · [Reproducible stage](v55-desert-stage.json.gz)

The Redwash merchant's original routes reached all 16 positions in each direction and refused a neighboring, unstaffed trade stance. The Sunshale attendant's original 20-position path passed in both directions and the native court observer refused its neighbor. In the closed-game Chromium fixture, the player walked to the staffed Redwash counter and bought two items using the original commerce owner with fixture prices. The original transaction was recorded once and first revealed the correct landmark. The trade and landmark were exact after cold reopen. The v55 Sunshale runtime reference remains pending UNI's scoped startup registration. [Redwash workday](v55-redwash-workday.json) · [Redwash Chromium commerce](v55-desert-redwash-browser.json) · [Sunshale workday](v55-sunshale-workday.json)

Seed −757 produced a native v55 Mountain town site at `[1,-1]`. A contract-aware survey ranked original foundation contacts outside the center and staged two original small houses with three bounded approach supports. Native movement passed both directions across 100 road positions, including 98 paving cells, while preserving the source save. Chromium walked into both houses, recovered an interrupted paving stage at revision 2, and preserved a prior receipt and an unrelated save. The medium butcher and tailor searches refused all tested poses on bearing, reservation, or foundation depth. This is a partial town rehearsal. [Native foundations](v55-mountain-town-foundations.json) · [Chromium replay](v55-mountain-town-browser.json) · [Butcher survey](v55-mountain-town-butcher.json) · [Tailor survey](v55-mountain-town-tailor.json) · [Stage](v55-mountain-town-housing-stage.json.gz)

The v55 desert village contains eight exact original beds in four houses. All eight grounded home positions and both directions of every home route passed in the existing physical creature engine on the reopened paved stage. The plan assigns eight deterministic resident identities pinned to the placement and paving receipts. Live projection, occupations, scheduling, and save continuity for those identities remain open. The archived 32-resident city assignment reproduced its original result. [Cold housing](v55-desert-housing.json) · [Creature routes](v55-desert-resident-routes.json) · [Resident assignments](v55-desert-resident-plan.json)

## Settlement qualification

| Classification | Fully qualified procedural witnesses | Required |
| --- | ---: | ---: |
| Village | 0 | 50 |
| Town | 0 | 50 |
| City | 0 | 50 |

The count is scoped to the full Alpha procedural gate. The reviewed seed/site cohorts, terrain shortlists, generated villages tied to installed review packets and authored demonstrations do not establish that gate. Each of the 15 biome/class pairs still requires ten qualified witnesses and the full set requires at least ten independent seeds.

## Remaining work

| Roadmap | Branch state and next remaining work |
| --- | --- |
| CIV0 recovery | Authenticated the v525 checkpoint, the frozen Builder source, the original classification ledger, and the parallel ownership register. Keep each new increment in this ledger. |
| CIV1 catalog | Requalify the 150 existing provisional placement contracts next, then work through the rest of the 3,030 versions. Complete native bearing, geometry, entrance, visual, and eligible production approval per exact version. |
| CIV2 geography | Qualify the current profile across the native complete-world cohort, widen source-compatible sites, and preserve surface, cave, landmark and conditional waterfront rules. |
| CIV3 foundations | Find a new source-exact medium wall site with complete ground support, preserve bounded fill, and verify every gate and approach. |
| CIV4 infrastructure | Prove the staged navigation check with real ordinary-world districts, then track every entrance, public route and connected gate. |
| CIV5, CIV6, CIV7 | Activate qualifying village, town and city populations through the ordinary world owner and reach the procedural witness matrix. |
| CIV8 identity | Regional names are exposed at preparation. District variety, local resources and economic specialization need ordinary-world evidence and UI integration. |
| CIV9, CIV10 | Prepared eight home assignments on the exact v55 village receipts and passed both directions of every home route. Project those homes through the existing creature owner, then verify occupations, work routes and unloaded continuity. |
| CIV11 | Generalize authenticated Redwash and Saffroncup commerce, replenishment, finite production funding and merchant stock using the existing Adventure and inventory owners. |
| CIV12, CIV13 | Generalize citizen interactions, quests, contracts and original institutions through the existing Adventure, Religion and Artifice owners. |
| CIV14 | Extend native patrols and integrations for legitimate damage, wildlife, defense and healthcare with the existing simulation owners. |
| CIV15 | Verify procedural construction, workers, trades, legitimate edits and chunk residency through cold saves and recovery. |
| CIV16, CIV17 | Qualify dense cities and all sixteen original acceptance gates, including current mobile and offline installed journeys. |

## Verification

- Forty-seven focused tests passed for Civilization, existing trade and production funding, unloaded workdays, and native actor pathfinding and cold roster persistence.
- Node 26.15.0 passed 17 focused composition, identity, geography, roster, road and plot tests. A separate earlier run passed 18 focused protected-terrain, Pack 3 placement, roster and road checks. Neither is a browser or device gate.
- The native oasis audit replayed the retained 64-position route in both directions, preserved terrain and water and revoked both replaced-world and reverted-edit surveys.
- The original catalog-offer audit passed its exact source, weighted-size, geography rejection and one-per-type contracts. It records metadata fixtures independently from approved placements.
- Reused the historical authorizations and Claude quality evidence within their recorded scopes. The new scoped v55 gate was rerun against the new terrain, stages and catalog. Broader release gates remain open. [Claude audit](../../2026-12-10-claude-quality-audit.md)

[UNI integration requests](DEPENDENCIES.md) · [CIV roadmap and sixteen gates](../../../civilization/CIV_ROADMAP.md#8-mandatory-alpha-acceptance-gates)
