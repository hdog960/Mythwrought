# Keystone Cloudglass Pocket Nursery

Pending owner review against development checkpoint 1453 `f2a133f6c6282a2e43e53b4287384f479dd3d646`. Candidate commit `76e20e79dfa48d71bc9ff9bcbd7859549a117cda` contains the stream correction, one added regression, the cache refresh and the exact passive reviewer. It contains no admission, signed receipt, permission, change to production catalogs or player data.

## Independent readback

Use a clean isolated checkout of the named parent with original line endings. Set `$packet` to this extracted folder, `$builder` to the clean pinned Builder checkout at `adcdef7351e4c18a0129c50624cad4f7889e828b`, and `$fresh` to an absent directory. The bundle and diff are alternatives. The bundle preserves the stock service worker CRLF bytes.

```powershell
foreach ($line in Get-Content "$packet/SHA256SUMS") {
    $pin,$path = $line -split '  ',2
    if ((Get-FileHash -LiteralPath (Join-Path $packet $path)).Hash -ne $pin) {throw $path}
}
git bundle verify "$packet/keystone-1453.bundle"
git fetch --no-tags "$packet/keystone-1453.bundle" refs/heads/codex/keystone-1453
git switch --detach 76e20e79dfa48d71bc9ff9bcbd7859549a117cda
node scripts/ci/build-stage-cache-manifest.mjs --check
node --test tests/prestige-surface-stream.test.mjs
node tools/civilization/prepare-passive-prestige-review.mjs "$packet/evidence" 4e23de515d4bafcde655aa0ebf4754ff4c88d2c60bd7cd55c3db0e4e4c4df064 "$fresh" "--builder=$builder"
```

Match the six review outputs and review the two exterior pairs and interiors under `evidence/site-1` and `evidence/site-2`. Only Dot handles the independent decision and any guarded catalog publication. No session contents or profiles are exported.

## Evidence scope

Keystone is `r1:greenhouse:mountain:small:001` at source `1cc1a21af2b9ac7fef28f5cda5c8cc0027a92b284bb567b05204744989dade8b`. One exterior door and two internal openings connect three rooms. Four fixed displays are inert and growth is disabled. The stock source reader rechecks those facts and the grounded visits. No new crop or job is inferred. All 570 prefab dependencies match.

* Site 1 is Slatefield, seed 167826651 region [8,18], [6521,18,14066]/0. It uses 227 foundation blocks, one stock recessed step, no cuts and two new pavers.
* Site 2 is Granitestead, seed 1518278573 region [-1,0], [-295,17,378]/0. It uses one recessed step, no foundation fill or cuts and three new pavers.

Both initial trials opened verified pristine placement.before images. Only the empty six banks came from the archives. These are fresh first placements in separate private worlds. The existing occupied layouts remain intact and neither is claimed to coexist with this layout. See inputs-provenance.json and both input requests. The first eleven metadata choices failed stock discovery and were discarded. The 1453 stock planner accepted both final locations on the first full check. Their unchanged native pairs were reused for the exact changed-shell browser runs. Site4 maps to site-1 and site5 to site-2.

## Render boundary

At the two actual road approaches, stock frame 499 lacked a ground section at each site with no pending upload or fault. The first streaming guard required a low player elevation and a Pack 3 roof. The approach elevations are 17 and 18 and these worlds have no Pack 3 bridge. The new priority uses a selected first upper section with a real non-air edit or mounted Manual 1/4 owner, below Y32. It leaves inner, body, existing occupied outer sections and upper selection intact. The eight occupied upper and 25 total limits are unchanged. It falls back for incomplete registries and nonempty Pack 5.

`stream-verified.json` records before and after selection on the two re-opened native paved worlds. Exactly one unbuilt outer section at each site gave way to its missing authored ground section. `site4.timing.json` and `site5.timing.json` preserve the original refusals. The new seal is `3808a599428fd7e0757d1b1ef1b974b2880a11cc10941b9cb76a892127b05bae`. The unchanged installed harness checked consecutive rendered frames before each exterior capture, every authored section during travel, both directions, stationary features and ordinary Settings Save. Separate Chromium sessions recovered each saved stage and all six banks after each origin refused connection. This is scoped residency evidence and does not measure frame rate or prove every camera angle.

## Clock

See trial-time.json. The first local prompt timestamp is a lower bound on the full prompt-to-publication interval. Five minutes was already exceeded before review. Time spent finding viable regions, diagnosing the two initial exterior failures and making a new release is included. Dot’s independent review and publication are still outstanding.
