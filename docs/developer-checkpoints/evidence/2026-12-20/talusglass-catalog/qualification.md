# Talusglass Retaining-Ridge Conservatory

One pending Mountain Village original. No catalog change or signed approval. Baseline is 1453, f2a133f6c6282a2e43e53b4287384f479dd3d646, 223 entries. This run depends on the private Keystone renderer candidate 76e20e79dfa48d71bc9ff9bcbd7859549a117cda. It assumes no Keystone admission. If production changes, check dependencies and reconcile the approval baseline before qualification.

## Shortest review

Apply only talusglass.delta.patch to the exact Keystone candidate. It touches only tools/civilization/prepare-passive-prestige-review.mjs. Alternatively, start from clean 1453 and use the full bundle to reproduce both code changes together. A full diff is also included. Preserve original line endings and use an absent directory for $fresh. Use the clean pinned Builder adcdef7351e4c18a0129c50624cad4f7889e828b for $builder.

```powershell
foreach ($line in Get-Content "$packet/SHA256SUMS") {
    $pin,$path = $line -split '  ',2
    if ((Get-FileHash -LiteralPath (Join-Path $packet $path)).Hash -ne $pin) {throw $path}
}
git bundle verify "$packet/talusglass-1453.bundle"
git fetch --no-tags "$packet/talusglass-1453.bundle" refs/heads/codex/talusglass-1453
git switch --detach 1d8b276f982da2921f1e194614f52136903e8100
node scripts/ci/build-stage-cache-manifest.mjs --check
node tools/civilization/prepare-passive-prestige-review.mjs "$packet/evidence" 5d16d5dc34ccd30ecfe15a17bf2b8d4cf226a2cda2475a4600cd33e667392983 "$fresh" "--builder=$builder"
```

Compare the independent output to review/, including the two unsigned sites and pending-only decision. Inspect all six PNGs. Session files remain private. Their hashes and timings are included. No old site layout, worker, road, gameplay or authority transfers.

## Observations

* r1:greenhouse:mountain:medium:001, 0d065a4743ce0f9759fba298ddc35bbeea9b75fde6f438b46d86ca48c7ae969f. The original L-shaped design has 489 foundation contacts and 364 connected walkable cells. The exterior entry and inner opening lead to four inert displays and the descending glass wing. Plants and irrigation are disabled. No staff service credited.
* Site 1 uses Slatefield 167826651[8,18], [6493,9,14120]/0. Stock refused paving on the first check then qualified the next. Eight cuts, 557 foundation cells, one recessed landing and two pavers.
* Site 2 uses Granitestead 1518278573[-1,0], [-299,17,378]/0. Stock accepted the first full check. No cuts, one foundation cell, one recessed landing and three pavers.
* Both runs started from verified empty placement.before banks in independent disposable worlds. They did not add a lot to, remove a building from, or establish coexistence with any occupied layout. See inputs-provenance.json. The archive has no player profiles.
* Exact shell 3808a599428fd7e0757d1b1ef1b974b2880a11cc10941b9cb76a892127b05bae. Each isolated launch required consecutive resident frames around the two exterior captures and owner coverage during the walk, two grounded courses, a normal Settings Save and independent offline recovery with the original loopback server stopped. A passing check is local evidence for this exact shell. Dot alone decides, verifies and publishes.
* trial-time.json gives the first observed local timestamp and all measured phases. Dot's original dispatch through verified publication is the full clock. No publication time is assumed.

The visible gap above the tall gallery wall is present in the source. At local X14 Z18 the wall fills Y1 through Y6, Y7 and Y8 are open, and the glass roof is at Y9. This trial makes no weather seal or structural certification claim.
