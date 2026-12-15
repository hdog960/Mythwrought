# v1252 Recorder native readback comparison result

The [original GPU memory buffer run](../recorder-v1252-ci-graphics/README.md) and the [alternate YUV run](https://github.com/hdog960/Mythwrought/actions/runs/49431852278) used the same recorded Recorder source, Chromium 145.0.7632.6, SwiftShader, 596 by 369 live game canvas, trusted input, 24 FPS request, 20-second automatic limit and 24 MiB cap. The alternate launch kept the pinned Playwright disabled-feature list and added only `GpuMemoryBufferReadbackFromTexture`. It recorded 15 native YUV readback requests and zero recorder GPU memory buffer copy calls. Both runs missed the existing manual stop gate and produced no clips. The automatic and save readback checks remained unexecuted.

| After trusted REC | Original GPU memory buffer | Alternate YUV |
| --- | ---: | ---: |
| First canvas notification | 85.914 ms | 121.773 ms |
| First GPU handler start | 434.161 ms | 497.980 ms |
| First GPU handler elapsed | 1,915.340 ms | 2,655.460 ms |
| First GPU handler thread CPU | 1.354 ms | 2.378 ms |
| First frame delivered to the track | 2,350.597 ms | 3,153.891 ms |
| First encoder input | 2,350.843 ms | 3,154.134 ms |
| Native Recorder start event | 2,379.100 ms | 3,164.600 ms |
| Later GPU handler median | 97.335 ms, 20 transfers | 103.838 ms, 11 transfers |
| Delivered-frame interval median | 99.613 ms, 20 intervals | 105.310 ms, 11 intervals |
| Available active time before the latest manual stop | 2,122.1 ms | 1,336.0 ms |
| Shortfall against the 2,450 ms active requirement | 327.9 ms | 1,114.0 ms |

The first long span moved from `SharedImageStub::OnCopyToGpuMemoryBuffer` to `RasterDecoderImpl::DoReadbackYUVImagePixelsINTERNAL`. The alternate first delivery arrived 803.294 ms later in the observed comparison. In both traces the frame reached the encoder within a fraction of a millisecond of delivery. The GPU-thread CPU time and trace nesting show a long native wait before the encoder. The trace does not identify a multi-second JavaScript handler or attribute the wait to shader compilation. These are two failed runs on separate shared CI hosts. The later-frame samples describe the moving prefix before each refusal. They cannot establish a stable recording rate or a timing improvement.

The observed startup wait persisted when the native readback route changed. There is no basis in these two runs to change the game capture path, move the trusted start, or extend the manual timing gate. A current hardware corroboration would use the existing full Recorder test on an assigned default-GPU lane. That run would keep the exact game and strict video assertions and remain a separate desktop result. It has not been executed. Physical iPhone remains a distinct gate.

The [alternate raw trace](original-video-startup-trace.json.gz) is preserved with uncompressed SHA-256 `80dc14779cfc80a2e0e689a7b1e96bfda5ffb3175cdaf8d0eb497ce095aa7f79`. The [original alternate proof](original-video-proof.json) has SHA-256 `0d928144eb0d8cffe2e4902aa456add09ab86f2d44c5a99dce8ece3f8ddd8ae0`. The [comparison](comparison.json) was derived from those originals and the preserved baseline. Run the same reducer from the repository root using:

```sh
node docs/developer-checkpoints/evidence/2026-12-14/recorder-v1252-native-readback-alternate/compare-readback.mjs
```
