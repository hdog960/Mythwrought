# Recorder v1238 Linux manual duration refusal

Pinned Linux Chromium `145.0.7632.6` used Vulkan SwiftShader at checkpoint `4553d037ca96a2a424df5c5ac51ae2843c88175c`. The trusted stop arrived 3155.9 ms after the late encoder activation and 6572.1 ms after the capture request. The source proof counted 17 rendered gameplay frames between activation and stop. Independent FFprobe found a 6.043167-second, 15-frame H.264 stream. It exceeded the existing 4.5-second manual clip threshold and the workflow did not execute the automatic case. [GitHub Actions job](https://github.com/hdog960/Mythwrought/actions/runs/49396773714/job/152035384341)

The correction keeps the original request deadline and requires three newly rendered gameplay frames after activation before allowing the test to dispatch a trusted stop. The original latest-stop limit, decoded frame checks, duration thresholds, resolution, encoder and 20-second game cap remain in force.

| File | SHA-256 |
| --- | --- |
| [Workflow proof](original-video-proof.json) | `0469f86ada01aba1afe7cb8a63379c484ebacfeb9d8952704bb6aed7c22e27d4` |
| [Stock game image](real-game-932x430.png) | `36903bf4a9817394a0a828cce35ef5158a6ffc8ff61ac1b4f8ac897d88df6b4e` |
| [Refused clip](real-original-game-three-second.mp4) | `2e2c84de3cd2870df17e76181f992cb48664bd869413d7257fc9ffc89e9337fb` |
