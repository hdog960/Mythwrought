# Cloudwell Rim Circuit orthogonal replay refusal

The second installed run used a fresh Chromium profile at `20261214-library-dungeon-rc1`, exact v1232 implementation `7416bcf3f20ddc9445894be0ada0406011f085d9` and manifest `b3413f97a9ad0a70248864b8b9e25270078502e764f93337161e24e10d392dab`. The orthogonal route SHA-256 was `c6f253e60e23678569e69f19d9f70519c7d7e183dd4004bcd683bef66e408e14`. The native survey for that route verified all 518 positions in both directions and preserved both original endpoints and the first attempt’s 286 accepted targets.

This run reached 282 stock approach stops. The last grounded witness was `[280.504285982, 5.999990530, 282.504285982]`. The next target was `[281.5, 6, 283.5]`, but the reported player pose was back at the exact original spawn `[0.5, 6, 0.5]`. The final in-game status read `Willowfield nearby`. The runner recorded zero browser errors. The cause of the displacement remains unknown. The new orthogonal waypoint, updraft, four original spans, and offline recovery remain untested.

[First installed diagonal refusal](../cloudwell-v1232-first-installed-refusal/REPRODUCTION.md) · [Orthogonal native fixture](../cloudwell-v85-rim-circuit-orthogonal-approach-native.json.gz)

To reproduce this scope, serve the same immutable v1232 stage on a private loopback URL, set `VEILREACH_ORIGIN`, `CLOUDWELL_RIM_RELEASE=20261214-library-dungeon-rc1` and `CLOUDWELL_RIM_MANIFEST_SHA256` to the manifest above, and use a fresh Chromium profile and output file with the standard pinned Playwright and Chromium setup.

```powershell
node tests/frontier-cloudwell-rim-circuit-browser.mjs docs/developer-checkpoints/evidence/2026-12-14/cloudwell-v85-rim-circuit-orthogonal-approach-native.json.gz FRESH_REPORT.json
```

Raw report SHA-256 after decompressing `report.json.gz` is `44472ddf825f220b2196e20c72dfde32debc5334993b4215049d6f072c100168`.
