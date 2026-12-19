# Recorder CI startup refusal at sequence 1303

The December 14, 2026 Recorder workflow checked out `ef0272eda156050e833420659de134f3a8067881`, continuity sequence 1303. Its installed product reference is v1276. In CI, all 14 native contracts passed. The first manual WebGL2 capture reached the real Recorder in Chrome `145.0.7632.6` with forced ANGLE Vulkan SwiftShader. The run stopped before qualifying either encoded clip, the automatic stop or exact save continuity. [GitHub run 49459724608](https://github.com/hdog960/Mythwrought/actions/runs/49459724608) · [Job 152253490430](https://github.com/hdog960/Mythwrought/actions/runs/49459724608/job/152253490430)

The trusted REC click occurred at browser time `7108.5 ms`, Recorder activated at `9467.3 ms`, and trusted gameplay movement began another `4.2 ms` later. The one-action stop gate requires at least `2450 ms` of active recording and three live movement frames before the unchanged `4500 ms` click-to-stop deadline. This leaves `2050 ms` for activation. The observed activation took `2358.8 ms`, so the earliest eligible stop was `11917.3 ms`, `308.8 ms` after the `11608.5 ms` deadline. The reported unavailable stop button is the harness’s deadline refusal after successful activation. Both startup trace flags were off, so this attempt does not identify the native stage that consumed those `2358.8 ms`.

Recorder source SHA-256 `dfca4dd953382bdf4fcbf99e338837e65c0191d1f0d08afd630a570032895bb6` also identifies the earlier v1257 Chromium 145 SwiftShader trace. That run measured `0.5 ms` in the `captureStream()` call, native `start()` returned `1.7 ms` after trusted REC, and its first native GPU copy took `3295.766 ms` wall time with `1.093 ms` thread CPU. Native activation arrived after `3827 ms`. The separately scoped v1254 Intel Direct3D11 offline test with the same Recorder source activated in `1787 ms` and stopped at `4241 ms` with `2454 ms` active. It decoded both real H.264 clips and retained exact historical world bytes. Separate hosts, renderer backends and browser versions prevent a speed comparison. [v1257 raw trace and measurements](../recorder-v1257-ci-graphics-trace/README.md) · [Offline Intel Direct3D11 result](../recorder-v1254-direct3d-isolated/README.md)

The [raw CI JSON](original-video-proof.json) has SHA-256 `8047bc7c77537ce647ccf3ab9c1c12ed9665d898b932f804fff5fd1bfeef6df9`. Its [GitHub artifact 16841768856](https://github.com/hdog960/Mythwrought/actions/runs/49459724608/artifacts/16841768856) is a 1,229-byte ZIP with SHA-256 `920994658d412aaaa9c35d9ca24fbb044669985e0f7717331b2c62b376fd0ebd`. The retained JSON remains available after artifact expiry.

For a distinct hardware check, serve the exact v1276 package `e71b95566203e4e15c3aa57237a3d7c74379762a` from an authorized loopback preview. On an idle Windows hardware lane, use Playwright `1.58.2`, Chrome with browser-default graphics, and `ffprobe` and `ffmpeg` on `PATH`. Use a fresh artifact directory. The package verification below succeeded at port `49265` without launching Chromium. The separate capture command remains pending on those exact bytes.

```powershell
$env:RECORDER_ORIGIN = 'http://127.0.0.1:49265/'
$env:RECORDER_EXPECTED_RELEASE = '20261214-original-needlewalk-owner-rc1'
$env:RECORDER_EXPECTED_MANIFEST_SHA256 = '619a920b8e15a90908c3ab279500550165ab3275436f922889e5e20528bd9ec6'
$env:RECORDER_ARTIFACT_DIR = "$env:TEMP/mythwrought-recorder-v1276-hardware-01"
node tests/gameplay-recorder-browser.mjs --verify-stage
node tests/gameplay-recorder-browser.mjs --offline --default-gpu
```

Record the reported GPU renderer before assigning hardware scope. The physical iPhone gate requires the authorized candidate through the creator’s existing Home Screen shortcut. Use the stock REC control during live movement, exercise manual and automatic stop, preview the exported moving clips and verify the native Share sheet and saved video. Keep the physical evidence and offline save continuity with the tested release. Neither the forced software refusal nor the earlier desktop pass qualifies iPhone capture, native Share or public deployment.
