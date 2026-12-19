# Exact v1257 Recorder graphics trace

GitHub Actions dispatch `49438004669`, job `152179881189`, checked out `53bb2e17ea8697636b0a0d30db958a4abe2f4729` and enabled the existing `trace_graphics_startup` input. The native Recorder suite passed 14 of 14. The installed manual case failed and the job uploaded the exact 106,206-byte artifact `16831644796`. The archive contains the untouched proof and native Chromium trace. Its SHA-256 is `ce103cbb7a3920032b91aecbe6b0d8841bd9091ac7f468f6d908ce22a51f1b9e`. The proof SHA-256 is `2d9a3a2cd5bf156d8c99b6092b45bd1bcf413adbf72a7e2165fbaf9e86aaecae`. The extracted trace SHA-256 is `20d2325782dd49fa1abd10389a17fca7a96bfdaf2451d22214b2e7654fe26472`. [Actions job](https://github.com/hdog960/Mythwrought/actions/runs/49438004669/job/152179881189), [original archive](original-job.zip), [raw proof](original-video-proof.json), and [derived measurements](measurement.json).

The runner used Linux Chromium `145.0.7632.6` with Vulkan SwiftShader, the same Recorder digest `dfca4dd953382bdf4fcbf99e338837e65c0191d1f0d08afd630a570032895bb6`, the live 596 by 369 canvas, a 24 FPS request and a trusted REC click. The active control appeared after 3,825.9 ms and trusted movement followed 2.8 ms later. Four gameplay frames elapsed during activation. The unchanged 4,500 ms deadline left 674.1 ms of possible active recording against the 2,450 ms requirement, a shortfall of 1,775.9 ms. It wrote zero clips. Automatic stop, decoded video and schema-1 recovery still require an executed run at that scope.

## Measured boundaries

Native trace values are milliseconds after the same run's trusted REC mark. UI activation is the separate browser runner observation after its trusted request.

| Measured event | v1257 SwiftShader traced | v1252 SwiftShader buffer | v1252 SwiftShader YUV | v1254 Direct3D pass |
| --- | ---: | ---: | ---: | ---: |
| First canvas copy or conversion request | 118.030 | 86.068 | 122.045 | 10.817 |
| Native first transfer start | 508.060 | 434.161 | 497.980 | Unmeasured |
| Native first transfer elapsed | 3,295.766 | 1,915.340 | 2,655.460 | Unmeasured |
| Native first transfer thread CPU | 1.093 | 1.354 | 2.378 | Unmeasured |
| Encoder support known | 1.755 | 1.728 | 1.590 | 1,782.276 |
| First video frame at Recorder | 3,804.613 | 2,350.663 | 3,154.044 | 23.424 |
| First actual encode | 3,804.785 | 2,350.843 | 3,154.134 | 1,782.377 |
| Active control | 3,825.9 | 2,377.9 | 3,164.0 | 1,787.0 |

The v1257 native GPU copy was `SharedImageStub::OnCopyToGpuMemoryBuffer`. The first copy flow completed at 3,804.334 ms and the frame reached the track at 3,804.402 ms. Four exported GPU copy spans completed. Three after the first lasted 175.349, 217.894 and 167.456 ms. A fifth span started at 4,380.653 ms without a full duration in the exported trace. Chromium recorded seven accelerated bitmap conversion calls and four matched copy flow pairs. The observed path had zero one-copy canvas notifications and zero YUV readbacks. Earlier SwiftShader YUV data retain the separate alternate backend and original failure. [Earlier SwiftShader comparison](../recorder-v1252-native-readback-alternate/README.md) and [Direct3D installed pass](../recorder-v1254-direct3d-isolated/README.md).

The unchanged active-time gate needs Recorder activation within 2,050 ms of the request. The first v1257 GPU operation occupied 3,295.766 ms by itself. Even eliminating the entire observed 508.060 ms before that native operation would leave the active-time gate out of reach if its measured duration persisted. Another canvas frame request, faster JavaScript control dispatch or an earlier draw would only affect those earlier boundaries. Chromium already submitted three copy requests before this native stall began. The actual encoder consumed the first delivered frame promptly. The previous untraced run's UI activation was 4,158.7 ms, 332.8 ms later. The two separate runs provide no tracing speedup estimate. [Untraced exact v1257 refusal](../recorder-v1257-ci-startup-refusal/README.md).

## Remaining diagnostic boundary

The trace separates browser request handling, canvas submission, GPU process copy wait, frame delivery, encoder support and encode. CrGpuMain records the enclosing copy span while the child IO thread continues to receive sync-token and scheduling events. The trace does not expose completion of the corresponding game's GPU draw, SwiftShader worker intervals inside the span, or the specific synchronization or mapping operation consuming its wall time. A nonblocking GPU retirement observation on the existing first post-REC draw, paired with Chromium or Vulkan fence and worker telemetry, could distinguish earlier source render retirement from a later copy-specific wait. A JavaScript frame counter or a timer around the draw call cannot make that distinction. This is a diagnostic candidate. The present traces support no Recorder pipeline correction within the approved source, frame-rate, timing and size contract.
