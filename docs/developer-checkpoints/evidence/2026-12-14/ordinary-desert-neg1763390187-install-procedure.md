# Original ordinary Desert Village on seed −1763390187

The guarded v1244 production fallback retains the historical first placement search. A verified Pack 3 physical section refusal starts one replacement search at the same natural site using the existing roof pose screen. It chose the same seven original versions and fit their exact supports, entrances, authored rotations and roof geometry. The native draft contains eight individual original homes, six connected roads and 494 paved cells. The two independent native reports produced identical placement and paving hashes. The first native search records actual original section refusals. [Section diagnosis](ordinary-desert-neg1763390187-roof-section-diagnosis.json) · [Independent screened draft](ordinary-desert-neg1763390187-roof-screen-native.json.gz) · [Actual production entry point](ordinary-desert-neg1763390187-roof-fallback-production-native.json) · [Native movement in both directions](ordinary-desert-neg1763390187-roof-fallback-native-approach.json.gz)

## Installed reproduction

From the checkout that contains the v1244 browser runner, set CHROMIUM_EXECUTABLE_PATH, use the pinned Playwright tooling from the shared setup, and serve the exact v1244 candidate at a fresh isolated loopback origin. Candidate source is c60d0446b9d2e8c3c44de381fad33efcae6d7077. Manifest SHA-256 is 22f2e1cb44e2307fe966ca9662394c8b670f7f076209463d68bc2144fdc93766. [Shared tool setup](../../../CROSS_CODEX_CONTINUITY.md#shared-tool-setup)

Run each launcher sequentially under one assigned Chromium lane. Use a new output directory and keep the same origin and profile between creation and exploration. The first runner replays one authenticated signed random draw through the original chooser at seed −1763390187, leaves the historical saves intact, and uses the installed worker while offline. The second runner follows the exact original grounded path, compares both world receipts, and verifies each named resident through the game's canonical owner before and after an offline reopen. The settlement service, creature and final device qualification remain separate requirements.

~~~powershell
$base = 'docs/developer-checkpoints/evidence/2026-12-14/ordinary-desert-neg1763390187-'
node --input-type=module -e "import{readFileSync,writeFileSync}from'node:fs';import{gunzipSync}from'node:zlib';for(const [input,output] of [['roof-fallback-native-approach.json.gz','route.json'],['roof-screen-native.json.gz','draft.json']])writeFileSync(process.argv[2]+'/'+output,gunzipSync(readFileSync(process.argv[1]+input)),{flag:'wx'});" $base EXISTING_FRESH_OUTPUT_DIRECTORY
$env:VEILREACH_ORIGIN = 'http://127.0.0.1:PORT/'
$env:CIV_ORDINARY_CHROMIUM_PROFILE = 'FRESH_ISOLATED_PROFILE'
$env:CIV_ORDINARY_REPLAY_RANDOM_DRAW = '-1763390187'
$env:CIV_ORDINARY_RANDOM_REPORT = 'EXISTING_FRESH_OUTPUT_DIRECTORY/creation.json'
$env:CIV_ORDINARY_STOCK_APPROACH = 'EXISTING_FRESH_OUTPUT_DIRECTORY/route.json'
$env:CIV_ORDINARY_NATIVE_DRAFT = 'EXISTING_FRESH_OUTPUT_DIRECTORY/draft.json'
$env:CIV_ORDINARY_EXPLORATION_REPORT = 'EXISTING_FRESH_OUTPUT_DIRECTORY/explore.json'
$env:CIV_ORDINARY_BATCH_WALK = '1'
node tests/civ-ordinary-random-world-browser.mjs
node tests/civ-ordinary-random-world-explore-browser.mjs
~~~
