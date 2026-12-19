# Physical control of 13 setback-only Forest poses

The exact v1251 comparison on untouched v120 seed 180 tested only the 13 [microgrid poses](ordinary-forest-180-v1251-bearing-microgrid.md) where all bearing misses were confined to the one-cell setback. The stock planner refused all 13 on plot surface. An in-memory copy of the digest-pinned planner then bypassed only those specific same-biome, unprotected native bearing misses outside each original footprint. All authored contacts, height, rotations, full Builder clearance rectangle, natural support rules and stock approach/collision logic remained active. The existing exact Pack 3 pose screen remained active at each proposed height.

The control found zero viable new plots. Six poses passed the roof screen and returned the stock clearance refusal. Seven returned the stock lowest-pose Pack 3 section refusal. Five of those seven failed the roof screen at every existing permitted height. The other two passed the roof screen higher and still failed to produce a plot through the untouched placement planner. The reported lowest-pose reason in those cases does not by itself prove a roof block at every height.

The first execution took 21.595 seconds and read three original geometry payloads. The source world and storage bytes were unchanged. No detached materialization, browser or release gate ran. The [raw result](ordinary-forest-180-v1251-setback-physical-control.json.gz) has uncompressed SHA-256 `4f330605d4fd907ee82607d1b32e69600ca4ba7df2ecc41fd2ab6d4373d56c10`.

```powershell
$forestEvidence = 'docs/developer-checkpoints/evidence/2026-12-14'
node --max-old-space-size=512 tools/civilization/audit-forest-setback-physical-control.mjs "$forestEvidence/ordinary-forest-180-v1251-nearby-clearing-layout-refusal.json" "$forestEvidence/ordinary-forest-180-v1251-wider-district-population-layout-refusal.json" "$forestEvidence/ordinary-forest-180-v1251-bearing-microgrid.json.gz" FRESH_OUTPUT
```

These measured setback-only poses provide no basis to change the current bearing rule. The two incomplete native layouts retain their own scope.
