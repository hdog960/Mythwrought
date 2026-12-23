# Recorder stage and disconnected document provenance

The v1257 SwiftShader first native canvas transfer alone took 3,295.766 ms against the existing 2,050 ms startup allowance. Its Recorder code SHA-256 matched the isolated v1254 Direct3D pass. These runs retain their original hardware, backend and scope. [v1257 native trace](recorder-v1257-ci-graphics-trace/README.md) · [v1254 hardware files](recorder-v1254-direct3d-isolated/README.md)

The installed test now verifies the exact manifest and served main and Recorder payloads when release pins are provided. The previous output recorded the checkout's Recorder digest. It checked that the release persisted after a disconnected reload, while the new check also requires the installed service worker to have supplied that document. The old evidence is unchanged. Capture timing, frame and byte limits, decoder checks, and Share runtime behavior remain governed by the current Recorder.

The browser-free verifier accepted exact v1273 `20261214-original-skyroot-fleece-rc1` at `http://127.0.0.1:49260/`, manifest `83a2fe3d65f1fe9101743fd3904f4b6889437a0a34a38d3f4ce2466e152fa930`, main SHA-256 `b3a6a96040ff6ebbd75c61538adfeb1ca4edbd536db9b3b2af0a4d789590e81d` and Recorder SHA-256 `dfca4dd953382bdf4fcbf99e338837e65c0191d1f0d08afd630a570032895bb6`. A wrong declared manifest refused before Chromium. All 14 existing native Recorder tests passed. The installed reload assertion is ready for the next authorized capture.

Use the existing Chrome, Playwright and FFmpeg tool setup. Pin the authorized candidate and use a new output directory. The second command is the next same-backend moving capture when the isolated Direct3D lane is available.

```powershell
$env:RECORDER_ORIGIN='http://127.0.0.1:49260/'
$env:RECORDER_EXPECTED_RELEASE='20261214-original-skyroot-fleece-rc1'
$env:RECORDER_EXPECTED_MANIFEST_SHA256='83a2fe3d65f1fe9101743fd3904f4b6889437a0a34a38d3f4ce2466e152fa930'
$env:RECORDER_ARTIFACT_DIR=(Join-Path $env:TEMP ('rec1273-'+[guid]::NewGuid().ToString('N').Substring(0,8)))
node tests/gameplay-recorder-browser.mjs --verify-stage
node tests/gameplay-recorder-browser.mjs --offline --default-gpu
```

Physical Share remains a separate target-iPhone gate. It needs the exact approved candidate on the existing Home Screen test installation. Verify the displayed build, disconnect and relaunch the installed app, record moving gameplay, play the automatic 20-second preview, open the saved video, then use the native Share sheet for a local save and open that file. Capture the iPhone model, iOS version, displayed build and both actual file outcomes without changing its existing world or installation. [Physical-device procedure](../../FLOATING_FIX_IPHONE_ACCEPTANCE.md)
