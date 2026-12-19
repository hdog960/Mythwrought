# v1254 isolated installed Direct3D Recorder

The exact v1254 Recorder passed manual and automatic stop, decoded moving H.264 video, and saved both authentic files while the game ran through its disconnected installed shell. It used the same clean `1cac8a94843fe041c05b9d7b5e91c60c486194bc` checkout, stage manifest `69e0eefdacabf226e897a675bbb578ab3c721295a41c997abb84463b1f941ce8`, Chrome 159 and Intel UHD ANGLE Direct3D11 as the [earlier timed refusal](../recorder-v1254-direct3d-refusal/README.md). No other test browser ran during this capture. The host reported 7% CPU and 3.79 GiB available just before launch. Startup tracing was enabled in this run. This single pair cannot establish a causal speedup.

Recorder activated 1,787 ms after the real input, compared with 2,293.3 ms in the earlier run. Trusted gameplay movement began 2.3 ms later. The actual manual click stopped at 4,241 ms with 2,454 ms of active encoding, within the unchanged 4,500 ms and 2,450 ms limits. The manual clip decoded 50 frames with 46 distinct samples. The automatic clip decoded 480 distinct frames at 23.997 frames per second over 20.002367 seconds. The real 596 × 369 canvas encoded at 596 × 368, its codec's one-pixel alignment. Both files are within the 24 MiB limit. The historical world bytes were exact and the report contains zero browser and WebGL errors.

The evidence applies to the exact tested desktop Chromium path. SwiftShader robustness, native Share and the physical iPhone Home Screen release gate remain open. Reproduce with `node tests/gameplay-recorder-browser.mjs --offline --default-gpu --trace-startup` in the exact checkout using the immutable v1254 origin, Chrome, Playwright 1.58.2 and ffmpeg/ffprobe.

- [Manual MP4, 351,985 bytes](real-original-game-three-second.mp4)
- [Automatic MP4, 2,506,212 bytes](real-original-game-20-second.mp4)
- [Exact JSON proof](original-video-proof.json)
- [Startup trace](original-video-startup-trace.json.gz)
- [Mobile-viewport capture](real-game-932x430.png)
