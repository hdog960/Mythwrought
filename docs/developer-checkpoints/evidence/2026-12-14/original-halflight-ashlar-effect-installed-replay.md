# Exact Halflight stock inscription effect replay

The optional installed mode extends the accepted v1248 original Halflight gathering and 25-tick Ashlar Brush journey. It uses the original v87 seed `27206` and the stock wiring introduced in `8851126c`. The earlier v1248 profile was disposable, so the current proof obtains its own receipts through the same stocked Wedge, Washer, Slat and Bellfloat controls. No ingredient, tool, landmark, reward or effect receipt is seeded or restored into the new profile. [Accepted v1248 acquisition and craft](original-halflight-ashlar-brush-installed-replay.md)

The replay uses the original accepted High Saddle stage `[554.5,155,516.5]` and Cairns approach `[627.5,142,589.5]`. It walks to the original `[631.5,142,589.5]` read pose with stock movement. The native control reached the same five original ground cells in 58 frames. At 15 sampled positions within the stock stop's original tolerance, the center aim hit the original lower stone `[630,145,587]` and the supported edge aim `[630.03,146.5,587.97]` gave a first hit at `[630,146,587]` and face `[630,146,588]`. The installed test checks those first hits and grounded poses from the real camera. [Prior native landmark source](../2026-12-12/v798-frontier-native-landmark-awards.json) ? [Prior installed Return Cairn witness](../2026-12-12/v800-halflight-cairns-landmark-stock.json)

The accepted face is refused before the original inscription has been read, with the Bound Wedge actually equipped, and with the Ashlar Brush aimed at the occluded center. The correct edge then presents and executes `Brush inscription` through the stock UI. The test binds the one new sibling receipt to the exact original inscription, the actual Gathering craft claim, the authored signature and the live source epoch. It checks the original landmark and Return Cairn receipts, terrain, Gathering and both stones for unchanged bytes or block identity. A disconnected service-worker reopen repeats the legal face with the equipped Brush and refuses a duplicate. The prior historical schema-1 save still reopens byte-identically. The observation neither mines the stones nor changes inventory. [Original observation authority](original-halflight-ashlar-observation-native.md)

Run with Playwright from the [portable setup](../../../CROSS_CODEX_CONTINUITY.md) against the immutable installed release. Set the exact authorized loopback origin, HTML release and manifest SHA-256. Use a new output file for each attempt.

```powershell
$env:VEILREACH_ORIGIN='http://127.0.0.1:PORT/'
$env:FRONTIER_FRAME_EXPECTED_RELEASE='EXACT_RELEASE'
$env:FRONTIER_FRAME_EXPECTED_MANIFEST_SHA256='EXACT_MANIFEST_SHA256'
$env:FRONTIER_FRAME_REPORT=(Join-Path $env:TEMP ('halflight-brush-effect-'+[guid]::NewGuid()+'.json'))
node tests/frontier-frame-browser.mjs --halflight-ashlar-brush-effect
```
