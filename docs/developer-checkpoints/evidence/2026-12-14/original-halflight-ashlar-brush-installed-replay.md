# Halflight Bellfloat Thread and Ashlar Brush replay

This check uses seed `27206` and the original `mythwrought-world-ascension-v87-halflight-cairns` profile. The unaltered native route fixture records 16 supported original cells, 237 forward physics frames and 238 reverse frames. The bounded search saw 151 reachable states and refused 585 occupied and 536 unsupported candidate checks, including repeat candidates approached from separate cells. The original terrain save SHA-256 was `85457e5ac77259ecd23bc82a2946f7ca29a1784d284bcdf388d1c90e02304096` before and after surveying. [Native producer and recipe](original-halflight-bellfloat-thread-native.md) ? [Native route](original-halflight-bellfloat-thread-route-native.json)

The installed replay uses the existing staged original Washer and Slat sources, including their real mining, collecting and crafting controls. It explicitly stages the original Bellfloat observation `[624.5,142,600.5]`, sets the stock sky clock, observes the native night resident fly and return to `[634.5,142,594.5]`, then walks all 15 stops using the standard ground controls to `[634.5,142,595.5]`. The installed test requires the new real Gathering receipt owned by that bird, the original 25-tick recipe and exact three consumed inputs, and identical Gathering bytes, terrain and historical schema-1 save after disconnected service-worker reopening. It leaves trace-dust use and a full natural approach from world spawn open.

Use the repository's [portable browser setup](../../../CROSS_CODEX_CONTINUITY.md) and serve the exact v1248 artifact from implementation `b0f1fc6b`. The manifest identifies `20261214-v1248` and the loaded HTML identifies `20261214-battlement-and-halflight-rc1`.

```powershell
$env:VEILREACH_ORIGIN='http://127.0.0.1:49217/'
$env:FRONTIER_FRAME_EXPECTED_RELEASE='20261214-battlement-and-halflight-rc1'
$env:FRONTIER_FRAME_EXPECTED_MANIFEST_SHA256='e07d82a1f6dd883847be1fcfe08f8868e771115c092c344de9b9fbcf9ebd388c'
$env:FRONTIER_FRAME_REPORT=(Join-Path $env:TEMP ('halflight-brush-'+[guid]::NewGuid()+'.json'))
node tests/frontier-frame-browser.mjs --halflight-ashlar-brush
```

The first setup command stopped before Chromium when the local PowerShell fixture writer added an incompatible byte-order mark. The corrected portable fixture is UTF-8 without the mark. That setup failure did not exercise gameplay.

The first actual installed attempt executed runner `3a391705fc67aedb44aa1a12d31f8ea544f17a78` with Playwright 1.58.2 and the exact v1248 artifact `b0f1fc6b0615f9630a39f502c9e2c0603d152d93`. The original `mob-kzq-5` flew and returned to the untouched perch. The player walked all 15 stops and collected exactly one Thread at revision 12, claim `bellfloat-thread:634:142:594:1`. Complete readback confirmed that only the Thread was added to Gathering stock. The runner then timed out before requesting crafting because a PowerShell input encoding error wrote `?` instead of the exact multiplication sign in an inventory label assertion. The subsequent ASCII escape changes only that literal representation. The first isolated Playwright context was disposable and closed on exit, so the required existing journey must be exercised again in the corrected run. [First stock attempt raw report](original-halflight-ashlar-brush-first-stock-refusal.json.gz), uncompressed SHA-256 `84abfec4b749f95ba9077dfa05c3802a95867ae32cd83cfe42b1df5d6d2f1627`.
