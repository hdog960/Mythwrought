# Enchanted Forest Large Market Pack 3 receiving boundary

Checkpoint `32749f53bc359b0dbd20d07b4d5002ee371a92b3` reuses the original north-facing `r2:market-square:enchanted-forest:large:01`, version `773ea5a02a824d3b40d54767d4c30efdd859be8318b16368edda03c5a8edb620`. The v1256 reconciliation inherited the exact source's v1048 bounded renderer refusal. The current renderer accepts the complete Pack 3 source at `[5,4,3]`. The same current renderer still atomically refuses `[0,4,0]` at section `0,1,0`. [Historical market refusal](../original-twenty-two-regional-markets-v1048-native.json.gz) · [Current reconciliation](../original-builder-handoff-v1256-196-qualified-reconciliation.json.gz)

The exact isolated stock composition cold-restored all 251 original `pack3:026` cells and reproduced the vertex and index bytes in seven physical sections. The largest ordered input is 20,580, the largest vertex count is 9,240, and the largest section buffer is 332,640 bytes. These maxima occur in different sections. The busiest input section is `1,1,0` at 20,580 inputs, 4,900 vertices and 217,560 bytes. [Exact owner buffers](forest-market-owner.json)

The joint native fixture mounted the original Pack 3 cells and 1,408 Manual 1/4 cells in 1.664 seconds, reopened snapshot `fb2528c7e1944c4ac94b276abbf2b854e50cf3cd5065b2ff3308ad332fd689ca`, and verified 1,190 clear route edges. The workday failed to identify a source-authenticated pair of public and staff areas. West herbs, east potions, west leaves, east timber, west crystals, east dyes, north lanterns and north charms each still lack a verified source anchor. Ordinary terrain placement, the authored service and installed optics remain pending. [Exact joint native result](forest-market-joint.json.gz)

The source-authenticated six-case screen took 5.941 seconds and found 312 of 1,024 distinct Forest Market physical partitions and horizontal alignments in the current Pack 3 raw budget column. Its minimum is 19,932 inputs after optional same-owner contacts. The unchanged renderer kept all 20,580 inputs at the selected native witness because they already fit. The five exact house controls require at least 24,156, 24,648, 25,512, 27,222 and 29,508 inputs with current contacts. Exact neighboring Pack 3 coverage gives the same minima. Destructible original opaque backing would put only Forest small 006 and Snow small 006 below 24,000, with no edit-safe owner demonstrated. [Six exact boundaries](neighbor.json.gz)

Run these scoped checks from the Mythwrought checkout with the pinned Builder checkout and fresh output paths.

```text
node tests/civ-forest-market-pack3-buffers-native.mjs <pinned-builder> <new-owner.json>
node tools/civilization/qualify-trade-building-family.mjs <pinned-builder> <new-joint.json> 0 1 --workday=market-square --derived --all-market-stalls --sources=r2:market-square:enchanted-forest:large:01 --fixture-origin=5,4,3
node tools/civilization/measure-original-pack3-neighbor-inputs.mjs <pinned-builder> <new-neighbor.json> r2:market-square:enchanted-forest:large:01 r1:house:temperate:small:006 r1:house:enchanted-forest:small:006 r1:house:temperate:small:005 r1:house:temperate:small:007 r1:house:snow:small:006
```

The `forest-market-joint.json` and `neighbor.json` raw hashes are respectively `2b9caaceb2918668ca10177da1ea5d74729cc9e3f0a895f77fb6b03fbe60ad05` and `121c9cceee2c062b887dae21e310cf1bfc9eaeeac4f5ef0356537dc3ddcb906e`. The source runtime SHA-256 digests are `db9525253a0563740af0f8096d8eff3bdec0cd346c2dc829e35a024d40091a11` for the Pack 3 owner and `95597780ef3377db2873465ba1b80f9371b833bacfa47358bae6bde01533d7a8` for the stock composer.
