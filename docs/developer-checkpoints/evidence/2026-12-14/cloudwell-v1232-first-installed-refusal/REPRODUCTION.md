# Cloudwell Rim Circuit first installed attempt

The first installed v1232 replay used implementation `7416bcf3f20ddc9445894be0ada0406011f085d9`, runner `ec8919034ba82bda20e72e9f842a9eff1528e0bf`, release `20261214-library-dungeon-rc1`, and manifest SHA-256 `b3413f97a9ad0a70248864b8b9e25270078502e764f93337161e24e10d392dab`. The native route SHA-256 was `9488de7544653628c21d2cccd5d9530780eaf8e49e776fd773087eee68995a78`.

The fresh seed-27206 v85 Chromium context reached 286 of the 502 planned stock-spawn stops with zero browser errors. At the next target `[285.5, 5, 287.5]`, the observed grounded pose was `[285.381700, 5.001211, 287.381700]`, 0.167301 blocks away horizontally. The stock tolerance is 0.14 blocks. The updraft, four original circuit spans, and offline journal recovery remain untested. The raw report SHA-256 is `841a04da11f51d7d9a7e28af53a093cd0765b8c1967b899d2e609075d47b2422` after decompressing `report.json.gz`.

Serve the exact v1232 package on a private loopback origin. Use a fresh output file and the pinned Chromium and Playwright environment. Set `VEILREACH_ORIGIN` to that loopback URL, `CLOUDWELL_RIM_RELEASE` to `20261214-library-dungeon-rc1`, and `CLOUDWELL_RIM_MANIFEST_SHA256` to the digest above. Run the exact harness against the original native route fixture.

```powershell
node tests/frontier-cloudwell-rim-circuit-browser.mjs docs/developer-checkpoints/evidence/2026-12-14/cloudwell-v85-rim-circuit-stock-approach-native.json.gz FRESH_REPORT.json
```

Lane 1 closed after the refusal. The separate Aetherwilds browser occupied lane 2, and the root-owned preview stayed running.
