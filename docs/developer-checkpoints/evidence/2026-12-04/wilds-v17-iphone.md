# Wilds v17 physical iPhone acceptance

Use the authorized `20261204-world-ascension-starfall-rc1` candidate from implementation `ecb9edc23ac23bfd2927259b06ade12316d05947`. Its stage is `20261204-v47`, with this manifest SHA-256.

```text
3482193e48946dd798c3c4b3b1eab0d8fde86e15b30e35f1118160fd227aebf3
```

Install the authorized candidate from its normal app URL as a separate iPhone Home Screen shortcut. Use a candidate origin reserved for this test. Keep the current shortcut and existing worlds available. Record the device model, iOS version, previous installed release, render preset, viewport, Low Power Mode and test date. Confirm the candidate release in the Device Check report before collecting timings.

- Import the v16 seed-2026 historical fixture first. Its SHA-256 is `38adc4cf3bd29102f7986b67df3c5c3879b999c3e861aff4b16185a33d7c3dc6`. Export the opened fixture using the stock Export action. The saved schema-1 edit is `[450, 256, 450, 3]`. [Historical v16 import](wilds-v17-device-inputs/history-v16.json)
- Import the v17 seed-42 Starfall fixture through the stock Import action. Its SHA-256 is `50e1f08ba367189c5b25acd02c9ed3f7617a39a497ea1307fe12e0434ac39695`. Both imports require unused seeds in the test installation. Normal New World still selects the development branch's v2 profile. [Starfall v17 import](wilds-v17-device-inputs/starfall-v17.json)
- Use the map coordinates and stock touch controls to reach the Starfall approach at `[1595, 8, -239]`. Walk to `[1595, 8, -232]` and return. From the inner approach, use Mine on the slate at `[1600, 9, -233]`. The crystal crest at `[1595, 15, -224]` should stay present. Save, close the shortcut, disable connectivity and cold reopen. Check the removed cell, crest and visible terrain again. Export the world and compare its exact generator and terrain edit with the expected single edit `[1600, 9, -233, 0]`.
- If the same session covers the Observatory, reach `[-200, 10, -589]` on seed 42. Walk the native approach and look up from `[-200, 10, -582]`. Confirm that the crystal roof at `[-200, 21, -579]` stays visible while walking. Use the proven route for this follow-up without altering the Starfall fixture's saved edit. [Installed Observatory route](wilds-observatory-v16-browser.json)
- After the offline check, reopen and export the historical v16 fixture again. Compare its profile, world and Pack 2 fields against the first export. Use the original app update and rollback protocol for a separate same-install production release check.
- After 30 seconds of steady foreground play, use Advanced Settings, Gate A Device Check, Run Device Check and Copy Report. Capture FPS, p50 and p95 frame time where reported, worst visible stall, deferred frames, viewport and GPU observations. The shared limits remain 25 resident owners, up to eight occupied upper owners and 7,077,888 upper GPU bytes. Record missing geometry, collision, touch and cold-loading issues alongside the report.

Both fixture payloads passed exact native export and inspection plus disposable import and duplicate-seed refusal. The older save and profile bytes stayed exact when the newer fixture became selected. Physical iPhone timing, acceptance and production publication remain open. [Exact installed Chromium result](wilds-starfall-v17-browser.json)
