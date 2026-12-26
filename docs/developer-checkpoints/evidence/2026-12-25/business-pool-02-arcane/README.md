# Arcane Retail · Business Pool 02

6 original shops with one ordinary village visit each. Dot can use these receipts to start the second-site review. No catalog entries were added. The browser proofs use detached development revision `c164b129146402885f78ed0dd5f2d0c346171995`.

[Reproduction guide](REPRODUCE.md) · [Open the screenshot gallery](gallery.html) · [Job and build index](index.json) · [Local pool handoff](handoff.json) · [SHA-256 list](HASHES.md) · [Replay results](replay.txt) · [Regression tests](tests.txt) · [Current-head tests](integration-check.txt) · [Worker tests](stock-journal-tests.txt) · [Patch verification](patch-check.txt)

| Original | Village and world origin | Existing item | Worker route |
|---|---|---|---|
| [Whitecap Winter Remedies](jobs/whitecap/job-ready-receipt.json) | Iceacre (1876, 7, -2802) | Meadow Dawn Dew | 18 stops |
| [Starfrost Cross-Lantern Arcanery](jobs/starfrost/job-ready-receipt.json) | Rimefield (-5183, 10, -2837) | Cliff Light Dust | 11 stops |
| [Starbark Unpowered Reliquary](jobs/starbark/job-ready-receipt.json) | Mosswick (-2789, 12, 345) | Cliff Light Dust | 18 stops |
| [Thistleford Herbal Physic](jobs/thistleford/job-ready-receipt.json) | Willowfield (-1928, 8, -2571) | Meadow Dawn Dew | 14 stops |
| [Stonewhisper Sealkeepers](jobs/stonewhisper/job-ready-receipt.json) | Slatefield (-1951, 10, -269) | Cliff Light Dust | 22 stops |
| [Starling Rune-Lantern Curios](jobs/starling/job-ready-receipt.json) | Willowfield (-1955, 10, -2592) | Cliff Light Dust | 54 stops |

## What the game did

Each exact turn-zero placement and paved road passed native terrain, support, two-way approach and paired entrance checks. The original Store Clerk (shopkeeper, aw:seed-trader) walks from the stockroom to the ledger-service counter. The worker uses walk-to-sales-counter, staff-sales-counter, return-to-stockroom and restock-original-shelves. Each worker file gives the world route and public cell, plus fixture offsets from the recorded origin. The installed report gives absolute mounted fixture positions.

Each new account receives eight units after completed work. The player buys one for 120 coins, sells it for 80 and buys one for 120. The player steps aside, trade becomes unavailable, and the clerk finishes another cycle. The next visit replenishes one unit. The resulting balance is 840 player coins, 1,160 merchant coins, eight units on the shelf and one in inventory. Settings Save reports “World edits verified and saved”. After the warm browser closes and the server refuses connections, a new offline Chromium process loads through the installed service worker and recovers the same clerk, workday, stock ledger, placement, fixtures and street.

## Integration checks

Use [arcane-retail-latest.patch](arcane-retail-latest.patch) on development `7ffcc320252e37d67c28c8246e13ca1b2717704e` with 504 catalog entries. It preserves the new gatehouse registration and refreshes the import map and offline cache. The shop code matches the browser-tested version. This checkout passed 61 regression tests. The additional six stock workday tests use one combined private build.

The installed browser proofs were captured on the 503-entry base in three cumulative private builds. [arcane-retail.patch](arcane-retail.patch) is the exact base patch for reproducing them. Each job identifies its own build and private cache hash. The combined build reproduced byte for byte. The optional [source patch](arcane-retail-source.patch) omits the generated import map and cache manifest. Use only one patch. After applying the source patch, regenerate those files with `node scripts/ci/build-stage-cache-manifest.mjs`.

[Prior source check](source-check.txt) · [Updated source check](latest-source-check.txt) · [Combined private build](private-rebuild.txt) · [Latest stock test](integration-stock-check.txt) · [Latest replay](latest-replay.txt)

## Scope and decisions

The two category-to-item assignments are implementation choices using existing Frontier Field Vial materials. There is no new item, role, spell, recipe, healing effect or price. Existing Redwash prices and AD6 completed-shift supply apply to independent accounts. Cauldrons stay unlit and the reliquary remains inactive. Whitecap, Starbark, Stonewhisper and Thistleford move a suspended lantern vertically to supported floor level. Starfrost and Starling retain their original standing lanterns. Thistleford and Starling are independent saves in Willowfield. Their lots overlap, so use them as separate placement proofs.

A tree partly covers the left edge of the Starbark view. The entrance is visible. Grounded players walked the last two stops to the counter in each browser run. The full outside route and both doors were tested in the mounted game world by the existing native verifier. Earlier attempts that stopped before a service interaction are excluded.

The patch supplies runtime registration, exact fixture handling, stock bindings, private candidate preparation, tests and the offline asset list and hashes. It leaves the production approvals and release ID unchanged. Only the detached test builds contain pending catalog rows. Do not publish the private overlays. No second-site or final catalog credit is claimed.

## Verify locally

Use a clean checkout at the browser base above for this exact replay. For the integration revision, substitute arcane-retail-latest.patch and pass the integration commit hash as the argument to check-sources.mjs. Set BUNDLE to the absolute path of this extracted directory. Node v24.22.3 was used.

```sh
(cd "$BUNDLE" && sha256sum -c SHA256SUMS)
git apply --check "$BUNDLE/arcane-retail.patch"
git apply "$BUNDLE/arcane-retail.patch"
node scripts/ci/build-stage-cache-manifest.mjs --check
node "$BUNDLE/replay.mjs"
node "$BUNDLE/check-sources.mjs"
node --test --test-concurrency=1 tests/civ-arcane-retail.test.mjs tests/civ-reviewed-general-store.test.mjs tests/civ-reviewed-paired-general-store.test.mjs tests/block-packs/pack-5/workshop-fixtures.test.mjs tests/civ-verified-pool-projection.test.mjs
node --test --test-concurrency=1 tests/civ-commerce-inventory.test.mjs tests/civ-reviewed-merchant-activity-radius.test.mjs tests/civ-tracked-pool-companions.test.mjs
```

The handoff file contains local job rows with relative paths. The projection runs only on those rows and leaves the canonical queue untouched. The replay calls the repository’s verifyCompanionPins and verifyReviewedGeneralStoreJob. Raw browser receipts and original reports are kept alongside enriched one-site receipts. The replay also verifies the exact Alpha allowlist, base approvals, original bytes, physical fixtures, stock policies, runner inputs and cross-file identities. Separate saved logs show the original execution and replay.

## Source and proof pins

Frozen Builder commit `adcdef7351e4c18a0129c50624cad4f7889e828b`, tree `37724a4ae58188243c8482dc97f36ba1cdc39b37`.

Alpha scope SHA-256 `ff853ff96e3eae37975ca63785f20cfe7b054d313e56d0263cc08bfa27db9563`.

Latest integration patch SHA-256 `d6cbae012ea3052798ba7c7f8b087962ca329680d56a940d67258c251deceb99`.

Browser base patch SHA-256 `aab8e6889f601abc9d84777050dfbf1998a5a2d3ec40153c4a055d59a8dcb54b`.


### Whitecap Winter Remedies

`r2:potion-shop:snow:small:01` at `civ:surface-v1:17666723:2:-4`. Unlit iron tripod cauldron, curio shelf and goods crate. Worker `civ:surface-v1:17666723:2:-4:whitecap:shopkeeper`. The last two approach stops were walked in the installed game.

- Original version  `605239296489196f6c8970fd16fb7d33f793d95f579269cb46017afe38ae449c`
- Installed report  `ac0fce07a8969e42260740ed5fa86fabdc70f6ea9a3807b9cab76b835399c16a`
- Native pair  `3532beaf58086992e66e0ec131f3c6a5eeac856794fbd94c60155a7f807da8f7`
- Private cache manifest  `32992b88015a601e1e6e5bb52b17a245d72b4000762677ca01c8fa009def1e7e`
- Native report  `29251aae93da4d14eea0ba49eab854e7090080839040b31b4de043a4665f1f76`
- Placement contract  `0cb61666c68218cd5013a6567b6963c1bc3bff5daf423d605222efb6b2e9f0be`
- Service ledger  `ad495a59f1483108cb68c1cb7d4965c9447e8b68e6fd4473123705c1a50646ad`

### Starfrost Cross-Lantern Arcanery

`r2:magic-shop:snow:small:03` at `civ:surface-v1:17666723:-7:-4`. Curio arcade, consultation table and two stock crates. Worker `civ:surface-v1:17666723:-7:-4:starfrost:shopkeeper`. The last two approach stops were walked in the installed game.

- Original version  `931ccd1ccde007fefb7d1345eb7bd2f4b719b47a0a6a5ac8949ac74ca3e01734`
- Installed report  `8db13f934134705588c4523f0c2434024ec4c6be2768add47c2b21e67c61cbe1`
- Native pair  `0dc6328370537a1b49ce9803a6bc74844048e8520aa93ef41b5b1db7858fb85a`
- Private cache manifest  `32992b88015a601e1e6e5bb52b17a245d72b4000762677ca01c8fa009def1e7e`
- Native report  `634f567c7e4e20ce367c26530e901153f4cdd7c6fc2630b23cded588c7e4bc09`
- Placement contract  `6f98e9d40f4feede817ee5bec1e51ffa60793aec6048138d8c429feef20d4055`
- Service ledger  `91d88a67ea23ef9156c5645667bfcfe649d9d8b69139a5519f727f42c506d266`

### Starbark Unpowered Reliquary

`r2:magic-shop:enchanted-forest:small:01` at `civ:surface-v1:1775983142:-4:0`. Inactive Sunspire plinth, ledger desk and stock crate. Worker `civ:surface-v1:1775983142:-4:0:starbark:shopkeeper`. The last two approach stops were walked in the installed game.

- Original version  `094650e3a289c51ea1bbd936d102164519f9541026299c0051d5fe831b05b967`
- Installed report  `fa2ae964a34861a9a57e889702109deb9236ac36c7fd35e846e1b1b4b9c6ec07`
- Native pair  `74c4c8b3c54b846b0e768c142623ac031fec04f9ca2b8b27f5a9f2cfe6334cac`
- Private cache manifest  `32992b88015a601e1e6e5bb52b17a245d72b4000762677ca01c8fa009def1e7e`
- Native report  `6ab557d5c3bd8f23b384f0fe80901abda40a50d750b3b97db339ade95bb4fd1c`
- Placement contract  `1a058b82e754a917739af5702a961a84934d9ab7b6be14234faaa811c7bc6259`
- Service ledger  `899b63aa0392b2f46bf87d9dba553dd89a2bda5b1e5bc89fde46502ad548d6db`

### Thistleford Herbal Physic

`r2:potion-shop:temperate:medium:01` at `civ:surface-v1:1417612859:-3:-4`. Unlit iron tripod cauldron, desk, curio shelf and stock crate. Worker `civ:surface-v1:1417612859:-3:-4:thistleford:shopkeeper`. The last two approach stops were walked in the installed game.

- Original version  `eaab48f76c226c53895b221464b3cdea7b39c87609f16e2cab4181a2c0db3716`
- Installed report  `039633dcfae4f821c28c32a2a7345d9815bad97b90fb10e111dc5854ee21b7c7`
- Native pair  `44d9c815d1f2827537f1b339df3ec7061630912c89547d1900f8cb8aa05ea07f`
- Private cache manifest  `32992b88015a601e1e6e5bb52b17a245d72b4000762677ca01c8fa009def1e7e`
- Native report  `2abb40eff2b7dd0b76e47f670aad091d8461188d99d7208ca1a387cabc8700a8`
- Placement contract  `db00dca85e4579b5b77f97fb6762b2d7e1ac4bc27d4d452146a4e1ce65d93a7a`
- Service ledger  `274c268d7e39ef1342ebd9b468dd69069a22b0410cf740ae3c87f5049b103b59`

### Stonewhisper Sealkeepers

`r2:magic-shop:mountain:medium:01` at `civ:surface-v1:1775983142:-3:-1`. Two inactive Sunspire plinths, desk and crate. Worker `civ:surface-v1:1775983142:-3:-1:stonewhisper:shopkeeper`. The last two approach stops were walked in the installed game.

- Original version  `4ec5520556c277e697a7009618f8da421d821445e676c78c35f93dd61c00b994`
- Installed report  `a22470e8da15d47bcf76f09e9b03852ae6021935625cd250d360b4a6b9c9bc63`
- Native pair  `89f96bad50112b5f9c4fd64afeeb5f9e7e36b03dd086aff0f21e38ebc989f257`
- Private cache manifest  `cbb3c9f78021f199b8b5327030894584ec055ab07e45e2f414892c8d2b762798`
- Native report  `dba010eb3e5bd73f994bb08ad2e713b066989931ebe32e5f6437610ffce63071`
- Placement contract  `dd2639b456a0fa2a69f3db17b37ccc7bebce625a7fcc94b43cf6dfd7a49ca544`
- Service ledger  `2d18d4e5cece1717df590c32140f5e8981b15e8ba27f716b1768509b2420b9e5`

### Starling Rune-Lantern Curios

`r2:magic-shop:temperate:small:04` at `civ:surface-v1:1417612859:-3:-4`. Three curio displays, a study table, a scroll bench and two storage crates. Worker `civ:surface-v1:1417612859:-3:-4:starling:shopkeeper`. The last two approach stops were walked in the installed game.

- Original version  `9414af072cd4504df40ca4c88b7ef5bd6fd2a5bf2779ae08b93efcc18486f088`
- Installed report  `a6325ea0817fef0fe964722175d674fce476c522945bb70bcb69c7e03591716f`
- Native pair  `96e81b3635f3d52e4d586fe1d42c40c87350b178447263d0a3d479ae465e22d7`
- Private cache manifest  `ce5cb1d40dea7d0dd52f6a8b31f6e19b13ba4b097036e4e7f065d5b2a240fff5`
- Native report  `fdf3ebcb06fa00257e63d061e82dd2347953e5182824f14eea11eaf18dfacdba`
- Placement contract  `4ad9d6c7e5f44b1d3fbd13331fb6d7b307ade2c5235352f682da1c2c3c85070c`
- Service ledger  `c2a74916dbf69c0cb2578cdceb7ac863ace0aa1b3f5679fbc377e340416a5f4f`
