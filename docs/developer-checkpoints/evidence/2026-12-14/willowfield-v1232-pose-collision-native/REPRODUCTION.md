# Willowfield same-world placement and the Cloudwell walking pose

The [second installed v1232 attempt](../cloudwell-v1232-orthogonal-replay-refusal/REPRODUCTION.md) reached 282 stock stops, showed `Willowfield nearby`, and reported the exact original spawn instead of the next trail approach. The previous grounded browser witness was `[280.50428598221635, 5.999990530215074, 282.50428598221635]`. The browser attempt did not record the frame when the placement froze input. The [first installed diagonal refusal](../cloudwell-v1232-first-installed-refusal/REPRODUCTION.md) has separate evidence.

The native replay uses the v1232 source `7416bcf3f20ddc9445894be0ada0406011f085d9`, release `20261214-library-dungeon-rc1`, immutable manifest SHA-256 `b3413f97a9ad0a70248864b8b9e25270078502e764f93337161e24e10d392dab`, and real seed 27206 in the v85 Cloudwell profile. It prepares the original ordinary Willowfield settlement via the production catalog and placement authorities, then reopens the private primary paving snapshot with the original construction owners. The reader models an absent IndexedDB scope on a cold world. It exercises no receipt commit or browser. The matched snapshots have six original plots, 406 road cells, placement SHA-256 `ba202b501647791029124a97d1d504fec8648bf23f02e28183d48167f566b0ac`, and paving SHA-256 `6e0e2cfff5014840cf18bcfc6e4b2b9a6dca0f1f3311e2777f9dbc004c5288a5`.

The stock voxel floor accepts the observed stance at its existing tolerance. With the original Pack 3 construction mounted, the full Pack 3 body query reported the natural floor box `[280,5,282,281,6,283]`, 114.54m from the nearest planned road. Before the correction, the additive collision call returned blocked, so the original same-world restore guard would choose spawn. With the correction, the full Pack 3 body query still reports the floor and the additive gameplay query checks the local shapes from the original 182-cell Pack 3 overlay. The guard accepts the exact recorded pose with both stock support probes true. All nineteen neighboring trail positions and both original spawn values were identical.

## Raw readback

| Execution | Uncompressed report SHA-256 | Native elapsed |
| --- | --- | --- |
| [v1232 baseline](baseline.json.gz) | `60a0eb21ee1d9f0c4851ed3ee514c32ee1724e2830a08dcadbe98d3d1e0f1fd7` | 45.454s |
| [v1232 with collision diff](candidate.json.gz) | `033d1ca304465759e623564bde01c8115d5785b57c8ba4aa8f183514f8a621ba` | 35.434s |

These elapsed times came from Node 26.15.0 on the same host with active independent renderer workloads. They show native qualification cost. Runtime speed and development savings remain unmeasured. Earlier setup attempts recorded missing profile, refusal of generic V8 admission, asset byte mismatch when pairing different checkout and manifest pins, unsaved-source from using the wrong storage namespace, and missing `mob-preview` in the first private clone. The recorded runs use pinned v1232 modules and asset bytes, normal V8 admission and scoped storage, and the existing preview dependencies.

## Repeat the candidate

Materialize the verified v1232 release checkout with `node tools/devkit/materialize-stage.mjs BASELINE_STAGE`. Create a private scratch directory containing a **copy** of its `src` tree and read-only copies or links for its `assets` and `mob-preview` directories. Preserve the original stage. From any checkout that contains the selective product commit, export its two source-file changes into a patch, then apply only that patch in the private native scratch directory.

```powershell
git diff --output=ABSOLUTE_PATCH 5dd1adadedcf8ba44a0d1b477dfb95d7a27c8f31 f52f152103307811672e510b99b54ed5fd1d4644 -- src/builder-assets/pack3-runtime.mjs src/voxel.mjs
Set-Location PRIVATE_NATIVE_STAGE
git apply --check ABSOLUTE_PATCH
git apply ABSOLUTE_PATCH
node --input-type=module -e "import{readFileSync,writeFileSync}from'node:fs';import{gunzipSync}from'node:zlib';writeFileSync(process.argv[2],gunzipSync(readFileSync(process.argv[1])),{flag:'wx'})" ABSOLUTE_BASELINE_JSON_GZ ABSOLUTE_BASELINE_JSON
Get-Content -LiteralPath ABSOLUTE_REPLAY_MJS -Raw | node --input-type=module - PRIVATE_NATIVE_STAGE FRESH_CANDIDATE_REPORT.json ABSOLUTE_BASELINE_JSON
```

The source expects Node's native `Response`, gzip decompression and crypto support. The positional native stage path is the absolute scratch directory from which the stdin module runs. The output file must be fresh. The private stage is solely for native collision reproduction. The installed proof uses a separately materialized release manifest and a fresh Chromium profile.
