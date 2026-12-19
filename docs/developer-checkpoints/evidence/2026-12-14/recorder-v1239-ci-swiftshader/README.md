# v1239 genuine Linux Recorder verification

GitHub Actions tested checkpoint `625a81422d585c970bed9a85673cd724f42693be` with Chromium `145.0.7632.6` and Vulkan SwiftShader. Both original H.264 clips passed the existing manual and automatic limits, moving-frame decode, and original schema-1 save checks. The manual input arrived 3155 ms after the request and recorded 10 additional game frames after activation. This successful run exercised the request deadline with the required new frames. The earlier one-frame and 6.043167-second Linux refusals remain tied to their own commits. [Exact workflow job](https://github.com/hdog960/Mythwrought/actions/runs/49410677492/job/152084777130)

| Clip | Duration | Bytes | Decoded frames | Distinct frames | SHA-256 |
| --- | ---: | ---: | ---: | ---: | --- |
| [Manual](real-original-game-three-second.mp4) | 2.821133 s | 34,704 | 6 | 6 | `2c03d7f59875da77753a23fc92bfbe84e2eceb8b584abb761d3f3799af25df36` |
| [Automatic](real-original-game-20-second.mp4) | 19.657600 s | 977,936 | 187 | 185 | `085efeca1307115209f853ec01d52b01cea1b100af023dcc8720a1bdbeb5beae` |

The retrieved GitHub artifact ZIP matched `4abf616e5b4e52ce792f227b8c2a942a61b9d2649d5b2b3d67a81988077d3b53`. FFprobe independently verified both dimensions, both durations and both frame counts from the archived streams. Offline Direct3D and physical iPhone acceptance have their own evidence. [Raw run proof](original-video-proof.json) · [Actual game viewport](real-game-932x430.png)
