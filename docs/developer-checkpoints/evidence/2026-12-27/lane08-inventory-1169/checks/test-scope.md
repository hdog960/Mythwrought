# Test scope

The patch was generated against detached development commit `15a1da0add3900df17bd384ed09ab37e6627fcd4`. A fresh sparse checkout of that commit passed `git -c core.whitespace=cr-at-eol apply --check --whitespace=error` and application of the patch. All 19 changed files matched the authoring checkout byte for byte. The cache manifest was rebuilt and checked in the isolated checkout. Generated deployment files are excluded from this patch.

The first broad run lacked the historical first-proofs fixture at module load. After loading the pinned fixture and its companion files from the same commit, 86 selected tests passed. The two cross-archive scans below need a full checkout of the evidence tree and remain outside these results.

- `recorded second stages meet the actual rotated lots and paved roads of other owners`
- `all seven archived finance first sites still conflict with independently admitted owners`

Run from an isolated patched checkout with Node 24 and BUILDER pointing to the frozen Builder tree.

```bash
node --test --test-concurrency=1 --test-skip-pattern='^(recorded second stages meet|all seven archived finance first sites still)' tests/{civ-inventory-*,civ-bridgefrost-entrances,civ-hearth-door-fixture,civ-seed-sorting*,ordinary-theater-hill-door-lanes,civ-agriculture-town-grain,civ-workday-save-position,civ-unloaded-workday,civ-tracked-pool-companions,civ-prestige-owner-claims,prestige-pack5-source-precheck}.test.mjs
```

The stock receiver, owner geometry, placement and road stages, fixture and workday checks run independently on each saved candidate. Root holds the authoritative queue and collision decision. No local check grants reservation, pool credit or publication.
