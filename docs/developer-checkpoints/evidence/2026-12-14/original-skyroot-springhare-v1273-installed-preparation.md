# Original Skyroot Fleece installed replay preparation

The exact v1273 candidate is product `8727d57ef21a755d664be5b0c1d365c5d244f560`. The served release is `20261214-original-skyroot-fleece-rc1` and immutable manifest SHA-256 `83a2fe3d65f1fe9101743fd3904f4b6889437a0a34a38d3f4ce2466e152fa930`. The stage check verified the served HTML, worker, manifest and the four core code payload hashes. The first preflight correctly refused the shortened manifest version label. The exact manifest names the build `20261214-v1273`. [Immutable package verification](original-skyroot-springhare-v1273-stage-verification.json)

The fresh browser run keeps a legacy seed-179 sentinel and selects RPG via the normal New World menu. Its loopback qualification parameter asks the stock picker to select the original v118 Springhare Dusk profile at unused seed 27206. Native stock admission passed and its initial pose is [0.5,6,0.5]. The installed runner checks the actual profile and grounded spawn before staging. For the original v843 watch it uses the same prequalified staged start [542.5,150,516.5] and observation [546.5,156,523.5]. The approach from world spawn to Skyroot remains outside this local stock scope. The short local collection leg uses normal movement from the observation stance to [546.5,156,526.5]. Native replay reached it in 44 grounded input frames and recovered the settled [546.5,156,526.4071431612027] while preserving terrain and Pack 2. [Historical dusk watch](../2026-12-12/v843-final-frontier-watch-stock/springhare-dusk.json) · [Exact native readiness](original-skyroot-springhare-v1273-native-preparation.json)

The runner obtains its own stock watch receipts, reads the same grounded Springhare, and taps Collect Springhare Fleece once from the local approach. It checks the exact actor identity, original perch, quantity, inventory display, immediate repeat refusal, all original terrain, profile and Pack 2 values, and the historical sentinel. A fresh disconnected Chromium process checks both durable ledgers before testing another original local approach inside the same collection window. The replay uses the original stock noon control and advances the browser clock to the previously qualified dusk window. Neither Fleece nor a watch or gathering receipt is staged. The installed outcome remains pending.

The original Padded Sleeve needs Fleece, Hollowstone Cold Bloom and Fiber Mat. Seep Case needs Seep Condensate, Fleece and Sight Caddy. The exact Skyroot profile lacks an admitted Field Vial owner and the Lattice reliefs where Cold Bloom and Seep were qualified. Gathering inventory is scoped per generator. The frozen 20-tick Sight Caddy recipe specifies Facetwort ×2 from Crystalwind Gardens, Dripglass Orchid from Verdant Cascades, and Clay Blank. Live Sight Caddy receiving and a same-profile path for these recipe ingredients remain open. [Original field recipe definitions](https://github.com/hdog960/Mythwrought/blob/bd89a261478e4cba4106f0cbce967bd8e53ef03f/src/veilreach-expansion/frontier-field-recipes.mjs) · [Original Sight Caddy recipe](https://github.com/hdog960/Mythwrought/blob/bd89a261478e4cba4106f0cbce967bd8e53ef03f/src/veilreach-expansion/frontier-archipelago-recipes.mjs)

The two preflight modes use Node without Playwright. The installed mode uses the existing pinned Playwright and Chromium setup and an assigned browser lane. Use a new output for each attempt.

```powershell
$env:VEILREACH_ORIGIN='http://127.0.0.1:49260/'
$env:FRONTIER_FLEECE_RELEASE='20261214-original-skyroot-fleece-rc1'
$env:FRONTIER_FLEECE_BUILD='20261214-v1273'
$env:FRONTIER_FLEECE_MANIFEST='83a2fe3d65f1fe9101743fd3904f4b6889437a0a34a38d3f4ce2466e152fa930'
$env:FRONTIER_FLEECE_PROFILE=(Join-Path $env:TEMP ('fleece73-'+[guid]::NewGuid().ToString('N').Substring(0,8)))
node tests/frontier-springhare-fleece-browser.mjs NEW_NATIVE_REPORT.json --prepare
node tests/frontier-springhare-fleece-browser.mjs NEW_STAGE_REPORT.json --verify-stage
node tests/frontier-springhare-fleece-browser.mjs NEW_INSTALLED_REPORT.json
```

Once the installed report contains `completed`, a closed exact profile can resume the disconnected phase with the same environment and `node tests/frontier-springhare-fleece-browser.mjs NEW_COLD_REPORT.json --cold-from PRESERVED_INSTALLED_REPORT.json`. The runner verifies the saved release and receipt bytes before the cold approach.

## Exact v1273 installed result

The immutable `8727d57ef21a755d664be5b0c1d365c5d244f560` package selected the original v118 scenario from the stock RPG New World control. The local watch and observation stances were prepared as documented. The actual Springhare browsed at its original Skyroot Saddle perch. Stock ground input reached collection range, and Collect awarded one original Fleece at receipt `springhare-fleece:546:156:527:1`. Daylight and immediate repeat attempts refused. A separate fully disconnected launch recovered the same watch records, exact Gathering receipt, terrain, inventory and historical schema-1 control, with zero page or WebGL errors. The final result was written 13.258 seconds after the first report write. Padded Sleeve, Seep Case, and broader Frontier integration still require their own gameplay evidence. [Exact stock and separate cold](original-skyroot-springhare-v1273-stock-and-cold.json)
