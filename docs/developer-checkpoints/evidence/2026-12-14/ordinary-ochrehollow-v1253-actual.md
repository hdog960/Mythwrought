# Ochrehollow ordinary v1253 native preparation and cold roster

The natural v120 Desert Village at seed `1467945716`, region `[-2,3]`, produced **Ochrehollow** at `[-1184,7,2730]` under implementation `29017e60`. The actual `prepareExploredSettlement` owner used the current 195-source catalog and the signed original before-image from the archived production stage. The runner supplied no positions, building selections, roles, or reviewed receipts to the solver. It verified that all source storage, schema-1 terrain and Pack 2 bytes stayed exact.

The genuine candidate has eight original plots, nine cold bedrooms, all required native services and seven linked roads with 703 paved cells. Its source contracts select Datewind Oasis Grain Shelter, the original Redwash butcher and Saffron Court Bathhouse. Some house versions and most physical positions differ from the separately preserved retained replay of the historical eight-plot layout. The native owner took 102.970 seconds with 72 geometry requests. This measures complete native preparation, with no speed comparison. The fresh cold cohort also rechecked the separate nine authored bedrooms and the exact stage pair from the actual preparation.

| Actual evidence | SHA-256 |
| --- | --- |
| Original placement receipt | `b4c9d1f5e9e37958bc23eb6823b5291181a5ae24a64f00a1ea1e2bd14fb6d24b` |
| Original paving receipt | `d9ac2c97307f97a8a9c2c854e6858527b95c7a64d6c4b05e0618970f1ab431c6` |
| Raw actual owner report | `21d30de737cf0d6441fed94952451b4976be5e07258ed93b4fc19dd5810111d8` |
| Exact stage pair archive | `8542522c7d0f5f954e9fb2cb582b2953771736b9bc33c9890a3c6d960022ad15` |
| Fresh cold roster archive | `4c5f8aa00009185dbd0e936c0dcb2e14a2b115e558ae9787851f094ffa667ac3` |

The historical paired archive contains the saved before-image without requiring a Personal workspace. Extract the original `placement` string from [the archived original pair](../2026-12-13/ordinary-desert-production-eight-stages.json.gz), gzip it as an input record, and supply its digest to `tools/civilization/audit-ordinary-production-entry.mjs`. The raw actual report includes the local extraction path as capture metadata. The archive and stage hashes provide portable provenance.

```sh
node tools/civilization/audit-ordinary-production-entry.mjs --cold-cohort docs/developer-checkpoints/evidence/2026-12-14/ordinary-ochrehollow-v1253-actual-owner.json.gz 21d30de737cf0d6441fed94952451b4976be5e07258ed93b4fc19dd5810111d8 docs/developer-checkpoints/evidence/2026-12-14/ordinary-ochrehollow-v1253-actual-stage-pair.json.gz NEW_PRODUCTION_COHORT.json.gz
```

Datewind’s exact stock test uses the existing grain contract for original `r1:farm-barn:desert:small:001`, source `d307d756c5cded505303775e899dd4816cf05a40d9b9a02cf1ab53b1104a949d`. The ordinary stock harness selects the public interaction and worker intent from the actual admitted plot. It preserves the older Saltwind behavior, canonical pricing and ledger checks. Syntax and native readback passed. Installed play, stock service actions, and physical device checks remain separate.


## Original grounded spawn and service controls

The native spawn route verified 2,578 positions in both directions with the stock controller, original generated terrain, Pack 2, and resident scenery. It reached the grounded observation point `[-1115.5,6,2572.5]` at 171.75 meters from the primary clearing. This is within the stock 185-meter discovery gate and 50 meters from the nearest new road. The point is outside all eight reservations. The 84.055-second pass checked 60,653 positions and preserves the three rejected edges and both verification traces. The installed input contains 1,251 physical overland stops.

The separate exact-stage service controls all verified forward and reverse: 53 native positions to the first public road, 163 to Redwash exterior, 13 through the original Redwash doorway, 198 to Datewind’s authored counter, and 78 to Saffron Court’s warm-room stance. These controls verify physical movement on the exact actual production draft. They neither place the stock world nor claim any service transaction. [Native spawn approach](ordinary-ochrehollow-v1253-original-spawn-approach.json.gz) · [Exact native service controls](ordinary-ochrehollow-v1253-native-service-journey.json.gz)

- Spawn approach archive SHA-256 `d3b78bce9396ec0aa0cd663f3a95500c50d2df2f2c00ae0c86c5eb0d38a1e959`.
- Journey archive SHA-256 `9d14d12137bfafacdaab77df3a9a97e3a191e6b13ef06557c09aa232dfc0a3d5`.

## Prepared installed gate

Use an assigned Chromium lane, an independently verified immutable build with the v1253 ordinary world owner, fresh output and profile, and the same origin for both launchers. The first uses the normal stock New World UI and one controlled original seed draw, then verifies the ordinary v120 Survival spawn offline. The second walks the full original route, waits for the game’s own generation, verifies all eight positions and both live receipts, and uses the original market, grain purchase and bath without save injection. It then reopens the same original profile cold. Neither launcher receives the native placement archive.

```powershell
$fixture = 'docs/developer-checkpoints/evidence/2026-12-14'
$run = 'FRESH_EXISTING_OUTPUT_DIRECTORY'
node --input-type=module -e "import {readFileSync,writeFileSync} from 'node:fs';import {gunzipSync} from 'node:zlib';import {join} from 'node:path';const [fixture,run]=process.argv.slice(1);for(const [source,out] of [['ordinary-ochrehollow-v1253-actual-native-cohort.json.gz','native.json'],['ordinary-ochrehollow-v1253-original-spawn-approach.json.gz','approach.json'],['ordinary-ochrehollow-v1253-native-service-journey.json.gz','journey.json']])writeFileSync(join(run,out),gunzipSync(readFileSync(join(fixture,source))),{flag:'wx'});" $fixture $run
$env:VEILREACH_ORIGIN = 'VERIFIED_PRIVATE_LOOPBACK_ORIGIN'
$env:CIV_ORDINARY_CHROMIUM_PROFILE = Join-Path $run 'p'
$env:CIV_ORDINARY_REPLAY_RANDOM_DRAW = '1467945716'
$env:CIV_ORDINARY_RANDOM_REPORT = Join-Path $run 'creation.json'
$env:CIV_ORDINARY_NATIVE_DRAFT = Join-Path $run 'native.json'
$env:CIV_ORDINARY_STOCK_APPROACH = Join-Path $run 'approach.json'
$env:CIV_ORDINARY_NATIVE_JOURNEY = Join-Path $run 'journey.json'
$env:CIV_ORDINARY_VILLAGE_REPORT = Join-Path $run 'first-stock-journey.json'
$env:CIV_ORDINARY_BATCH_WALK = '1'
$env:CIV_ORDINARY_RENDER_PRESET = 'battery'
$env:CIV_ORDINARY_WALK_PITCH = '-1.15'
node tests/civ-ordinary-random-world-browser.mjs
if ($LASTEXITCODE -eq 0) { node tests/civ-ordinary-desert-village-browser.mjs }
```

Use the pinned shared Playwright dependency and Chromium path documented in cross-Codex continuity. This remains ready for the first assigned stock lane. No installed execution or strict settlement credit has been claimed.


## First installed new-world capture

The verified loopback candidate uses build `20261214-v1253`, release `20261214-duneshift-and-cloudwell-rc1`, and a 1,490-asset manifest with SHA-256 `a5e8b78785d708c137801f3a6cf5faecefee24ac171c50b74bd2111d58ba4625`. The served shell, network recovery document and module, production catalog pins and approvals, and ordinary generation, site, terrain, cohort and materialization owners were checked against the immutable manifest and the independent native source checkout before the browser started.

The first fresh profile created the ordinary v120 Survival world with one controlled browser-random draw in 14.910 seconds. It opened offline at the exact original grounded spawn `[0.5,9,0.5]`, with the ordinary save lease and no initial settlement, citizens, trade or browser errors. The stock launcher then reopened that same profile and began walking normally. The New World evidence stands alone and does not qualify the journey or services. [First stock creation](ordinary-ochrehollow-v1253-stock-creation.json)

- Raw stock creation SHA-256 `5eaec2b402078adf135e9ccd168f079b7192d87a733eb055d8ea9ff4129f5fc1`.

The first installed Survival route completed all 1,251 browser stops in 893,842 ms. Its stop list matches the original verified approach and all observed player poses stayed grounded in Survival. The last position is `[-1115.6052798642606,6.000574233864896,2572.5000325422316]`. The untouched first profile was still waiting for normal placement and resident registration when this checkpoint was taken. No stage was applied, no browser error was recorded, and this is approach evidence only. [Installed approach checkpoint](ordinary-ochrehollow-v1253-stock-approach-checkpoint.json.gz)

- Raw compressed approach checkpoint SHA-256 `7942fe8b0c5a9432dafc116a2d44801252629f802819cb0ad5cf58842a7e94fa`.

## First stock layout and exact native readback

The first normal stock generation committed eight original plots. Seven poses, all source versions and turns, and the order matched the standard native preflight. Original house `r1:house:desert:small:011` used `[-1163,9,2545]` instead of the preflight's `[-1161,9,2553]`. The strict comparison refused the first journey after all 1,251 grounded stops and before the public services ran. It reported zero browser errors. [First raw refusal](ordinary-ochrehollow-v1253-first-stock-layout-refusal.json.gz)

The same original profile opened offline through the exact v1253 service worker with the original save lease. Its world-local index and both committed receipts verified. The game started at grounded spawn again. The observed site had 709 original paved cells and these exact stage digests:

- Placement `3412b2954bb3c6edefda5f442d4f923742518af8d62cab109b62d7a586296ea2`.
- Paving `0e5c2033036d714ec9f68150ed0a4165c66d08959b179f896fbe696b12160d10`.
- Cold stock observation raw SHA-256 `c6303be0469921a7e71e7f1017b58cb86068bafa4baefa64abb819a6550b6306`. [Cold stock receipts and owner save images](ordinary-ochrehollow-v1253-stock-cold-receipts.json.gz)

The separate 19.246-second retained native replay recovered all eight exact stock poses and nine original homes. Its independent placement order and 693-cell road differ from the genuine stock result. Its initial assumed Redwash lane was also one meter above the saved grade on its approach. [Retained pose corroboration](ordinary-ochrehollow-v1253-stock-poses-retained-native.json.gz)

The native journey reran against the actual cold stock save images, checked all 709 saved pavers, verified nine original bedrooms and all required service bindings, and read the actual grounded support across the original Redwash opening. The stock-bound street, Redwash exterior, doorway and interior, Datewind counter and Saffron stance all verified both ways. The street has 53 native positions, the exterior 163, the interior counter leg four, the barn leg 199 and the bath leg 78. This physical verification used the real save snapshot in a private native world and kept its terrain and sidecars byte-exact. The original independent native stage input also reproduced its prior journey exactly after the tool change. [Stock-bound native journey](ordinary-ochrehollow-v1253-stock-native-service-journey.json.gz)

```powershell
$fixture = 'docs/developer-checkpoints/evidence/2026-12-14/ordinary-ochrehollow-v1253'
node tools/civilization/audit-ordinary-desert-village-journey.mjs NEW_JOURNEY.json "$fixture-stock-cold-receipts.json.gz" "$fixture-stock-poses-retained-native.json.gz" "$fixture-original-spawn-approach.json.gz" --stock-capture=c6303be0469921a7e71e7f1017b58cb86068bafa4baefa64abb819a6550b6306
```

The verification command reads archived evidence only. To observe an original disposable profile again, use `tests/civ-ordinary-stock-receipt-browser.mjs OUTPUT PROFILE RELEASE SEED GENERATOR SITE` with the same independently validated preview origin, pinned Playwright installation and closed profile. The tool uses the existing offline worker, reads only this world's ordinary index, two receipts and construction owners, and closes the profile. A recovery step requires the original profile itself. The archived owner images are native verification inputs and confer no authorization to inject a game save.

The next installed run resumes the same closed profile. Use the earlier browser command with the proven stock native journey, omit `CIV_ORDINARY_RANDOM_REPORT` and `CIV_ORDINARY_NATIVE_DRAFT`, set `CIV_ORDINARY_RESUME_EXPLORATION` to the uncompressed first refusal, and use a fresh report path. The runner requires the complete actual first grounded walk and exact independently corroborated live receipts. Its restored position chooses either the same trusted endpoint or the original plain Survival spawn and a full grounded return. This checkpoint does not claim installed service actions, cold service ledger recovery, or strict settlement acceptance.

## Reconstructed exact stock stage pair and complete road graph

The seven actual road connections are the earlier native production paths with the path to the shifted `:011` house recovered from the separate exact-pose replay. Their ordered, deduplicated interior coordinates reproduce all 709 observed stock pavers. Their lengths are `[47,83,97,121,138,76,161]`. The original paved-navigation verifier crossed all seven exact roads both ways on the actual cold world.

The portable native reconstruction opens the original before-image and the real retained placement and paving saves in memory. The canonical save owner restores the exact placement journals and the existing paving owner reconstructs the original ordered cells. Both deterministically encoded stages match the exact SHA-256 commitments from the installed Civic placement and paving receipts. The stages also pass the standard consecutive-stage validation. This recovers the exact committed originals from evidence. It does not claim another installed placement or modify a browser profile.

The unmodified production cold-cohort checker mounted those original stages, verified all eight exact stock plots, and recovered all nine bedrooms and complete native services. The reconstructed native cold cohort can therefore use the existing strict acceptance reader when an installed terminal service capture is available. [Exact owner report](ordinary-ochrehollow-v1253-stock-recovered-owner.json.gz) · [Exact original stages](ordinary-ochrehollow-v1253-stock-recovered-stages.json.gz) · [Fresh cold native cohort](ordinary-ochrehollow-v1253-stock-recovered-cohort.json.gz)

```powershell
$fixture = 'docs/developer-checkpoints/evidence/2026-12-14/ordinary-ochrehollow-v1253'
node tools/civilization/recover-ordinary-stock-receipt-evidence.mjs "$fixture-stock-cold-receipts.json.gz" "$fixture-actual-owner.json.gz" "$fixture-actual-stage-pair.json.gz" "$fixture-stock-poses-retained-native.json.gz" NEW_OWNER.json.gz NEW_STAGES.json.gz
node tools/civilization/audit-ordinary-production-entry.mjs --cold-cohort "$fixture-stock-recovered-owner.json.gz" 40b34ab5e3dffd53b0e30b5ee337801ace2ec2c934d86a4e8dc43c1652abf538 "$fixture-stock-recovered-stages.json.gz" NEW_COHORT.json.gz
```

- Exact recovered stage pair SHA-256 `0f357c2e399827882cc134fa3c71a69622c6a81c1c72cde1735de2942e607b05`.
- Fresh native stock cold cohort SHA-256 `e7786f9a90f03bea855a30bafebcc84fe4f4256e7e69763563fbe990ffb7648a`.

## Exact v1253 installed stock and cold qualification

The original stock profile reopened at spawn offline and walked the 1,251 grounded return stops in 859,418 ms. The run matched both reconstructed stock stage digests and all eight original placements, observed the same 12 citizens, followed 19 public-road stops, and discovered Ochrehollow. At the original counters, Redwash sold a twig for 120 coins and bought it back for 80, and Datewind's grounded worker completed a grain cycle before the player bought the original grain for 120 coins. The remaining wallet was 840 coins. The player reached Saffron Court's original staffed warm room and used it. A cold offline reopen preserved both receipts, the full exact service ledger, the village and bath map markers, and all 12 citizens. The runner exited 0 with zero observed browser page errors.

The unchanged strict settlement checker accepted this individual Desert Village candidate with eight plots, seven roads, 12 citizens, 1,526 grounded stops and 259 visited chunks. The earlier Copperfold site uses the same seed. Ochrehollow covers a separate region and adds a site, while the independent-seed count remains unchanged. [Installed acceptance](ordinary-ochrehollow-v1253-installed-acceptance.json.gz) · [Selective strict intake](ordinary-ochrehollow-v1253-strict-intake.json)

- Installed raw SHA-256 `6370e9be57003c56f68ddf34c80cc30a9545295e6016398940512de954a77963`.
- Installed archive SHA-256 `6831f1bf99f3644059c82435152249da499e3af41194c7acbb6fc7e48af7a9b4`.
