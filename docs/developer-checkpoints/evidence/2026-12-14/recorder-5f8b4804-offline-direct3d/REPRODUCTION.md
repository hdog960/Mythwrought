# Recorder offline Intel Direct3D qualification

This run used exact recovery checkout `5f8b480477186ca016b79c006a07093cd5884c61` and the immutable `20261214-recorder-lifecycle-private-rc1` stage. The stage implementation is `79fa9cb28a99df2ddefeb46fc2a9cdd8663bf1d4` and its manifest SHA-256 is `8e2fae3e4644ee4fb75c47c1e3cfc7d60979f76eb7882a24a4a142dea5864390`. All 1,473 staged files were checked against that manifest before the run. The Runner and Recorder SHA-256 values appear in the raw provenance beside the clip proof.

The installed Chromium 159.0.8154.58 worker served the disconnected game using Intel ANGLE Direct3D 11. The manual H.264 clip is 3.128733 seconds with 44 distinct decoded samples. The automatic clip is 19.984933 seconds with 480 distinct decoded samples and moving frames in every third. The 24 FPS request and 24 MiB cap applied. Both clips passed real preview, Save Video download and independent FFmpeg decoding with exact schema-1 save bytes and zero browser and WebGL errors.

Actual manual timing was 1,763 ms from request to activation, 3,153.8 ms from request to Stop and 1,390.8 ms from activation to Stop. The earlier 5.053533- and 5.8328-second files remain separate failed results. This run used the corrected request-timed harness. A preliminary preview launcher was stopped before browser launch when its readiness event was missed. The actual run started a fresh browser context, occupied renderer lane 2 while Copperhall occupied lane 1, and exited successfully. [First duration refusal](../recorder-79fa9cb2-offline-direct3d-manual-duration.json) · [Activation-timed refusal](../recorder-a2745ac4-offline-direct3d-activation-duration.json)

Reconstruct and check the exact private stage with the portable recovery recipe. Serve it from the recorded checkout's preview command at `http://127.0.0.1:4227/` and use a fresh artifact directory. Run this from the exact recovery checkout with the pinned Playwright, Chromium and FFmpeg tools configured as in the recipe. [Portable recovery and stage construction](https://github.com/hdog960/Mythwrought/blob/5f8b480477186ca016b79c006a07093cd5884c61/docs/developer-checkpoints/recovery/2026-12-14-personal-1262/UNVERIFIED.md)

```powershell
node tests/gameplay-recorder-browser.mjs --offline --default-gpu
```

The separate integration candidate `fcfef83d30c8aaa68e50f1db6fbba440c5d0cb6d` contains the exact Recorder runtime and runner bytes. Its 24 native Recorder and provenance checks passed. The integrated package needs its own installed replay, and physical iPhone Save Video and Share remain separate release gates.
