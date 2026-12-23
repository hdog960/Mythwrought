# v1257 Recorder CI startup refusal

GitHub Actions run `49436887703`, job `152176057319`, checked out exact v1257 `53bb2e17ea8697636b0a0d30db958a4abe2f4729`. All 14 native Recorder checks passed. Playwright `1.58.2` ran Linux Chromium `145.0.7632.6` with Vulkan SwiftShader and the existing true gameplay REC and movement controls. The regular runner had graphics tracing disabled. The job uploaded artifact `16830658822`, a 1,237-byte archive containing only the incomplete proof. The exact extracted report SHA-256 is `d0b12f36fc860ed0838fece1faf28e53b23ed0888f150245785a569ebee5f9e6`. [Job](https://github.com/hdog960/Mythwrought/actions/runs/49436887703/job/152176057319) and [unaltered raw proof](original-video-proof.json).

The trusted REC click arrived at page time 15,509.0 ms. The active recording control appeared at 19,667.7 ms, 4,158.7 ms after REC and after four rendered scene frames. Trusted gameplay movement began 3.0 ms after activation. The strict 4,500 ms stop window left 341.3 ms of possible active recording against the required 2,450 ms. The resulting shortfall was 2,108.7 ms. The audio context was already running and the preflight recorded zero pending chunks. The runner produced neither clip. Automatic stop, decode, Share and historical-schema save checks need their actual execution.

## Distinct measured startup intervals

Native trace times in the first three columns are relative to their own trusted REC mark. The fourth column uses each runner's active-control observation. All four jobs used Recorder source SHA-256 `dfca4dd953382bdf4fcbf99e338837e65c0191d1f0d08afd630a570032895bb6`.

| Run | Encoder support known | First video frame received by Recorder | First encode entry | Active control |
| --- | ---: | ---: | ---: | ---: |
| v1254 isolated Direct3D | 1,782.276 ms | 23.424 ms | 1,782.377 ms | 1,787.0 ms |
| v1252 SwiftShader GPU memory buffer | 1.728 ms | 2,350.663 ms | 2,350.843 ms | 2,377.9 ms |
| v1252 SwiftShader alternate YUV | 1.590 ms | 3,154.044 ms | 3,154.134 ms | 3,164.0 ms |
| v1257 SwiftShader | Unmeasured | Unmeasured | Unmeasured | 4,158.7 ms |

The successful Direct3D run delivered the first real canvas frame promptly and then waited for Chromium's encoder support query. The raw Direct3D trace SHA-256 is `e7cff6c9129403739f0c50a1b5d249d68ef5f04cedd6111d3aabf54d2de6f333`. In both measured SwiftShader refusals, the encoder became ready early and received its first frame only after the long native GPU copy or alternate readback. Encoding began within 0.18 ms of that first frame. The earlier v1254 Direct3D refusal had 2,293.3 ms activation and no startup trace. The v1245 SwiftShader run passed with 1,909.8 ms activation. These separate observations establish where the measured waits occurred. The latest untraced run leaves that distribution unmeasured. [Exact Direct3D proof](../recorder-v1254-direct3d-isolated/README.md), [alternate readback comparison](../recorder-v1252-native-readback-alternate/README.md), and [v1245 SwiftShader pass](../recorder-v1245-ci-exact/README.md).

An additional canvas frame request would target a pending request bit that Chromium had already acted on in the measured SwiftShader runs. The completed copy waited in native GPU code in both measured readback paths. Changing the request rate, motion timing or the existing test deadline has no demonstrated causal benefit. A before-click encoder warmup would address a separate Direct3D interval and would change what the cold test measures.

## Next measured result

Use the existing `gameplay-recorder.yml` workflow dispatch on the exact failing v1257 checkout with only `trace_graphics_startup` enabled, or run the already-supported `node tests/gameplay-recorder-browser.mjs --trace-graphics-startup` on equivalent Linux Chromium and the same immutable v1257 shell. Keep the original SwiftShader flags, 4,500 ms request limit, 2,450 ms of active video, three live movement frames, full source canvas, 24 FPS request, 20-second automatic cap and 24 MiB limit. Preserve the raw trace and compare first canvas notification, first GPU transfer start and CPU/wall duration, first frame received by Recorder, encoder support known, first encode and active state. If the trace reaches the usual clip gates, keep the original encoded and decoded checks. This experiment was not launched in the isolated analysis session. Native Share and the actual iPhone gate remain separate.
