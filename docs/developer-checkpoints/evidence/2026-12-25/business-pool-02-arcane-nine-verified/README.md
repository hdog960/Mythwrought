# Mythwrought · Arcane Retail

This is the intake patch for `development` at `8c8091b7bf352aec111c54ff8351baaf4bc43a12` with 515 catalog approvals. Use **Arcane-Retail.patch** in this folder once. The older cumulative patches inside gameplay ZIPs are for reproduction on the pinned historical checkout only. The six Batch 01 jobs already integrated in `f8943da9` are excluded from handoff.json. Their original receipts replayed and 114 historical job files matched without repeating any transactions.

Nine additional installed jobs have one verified ordinary settlement each. Dot retains the second-site qualification. No approvals, world content, price tables, public releases or catalog counts are written by this patch. The private QA manifests contain pending sources. Their exact hashes differ from the target checkout cache and are preserved separately per merchant.

The original clerk uses the existing seller, service counter and workday code. Potion shops sell Meadow Dawn Dew. Magic shops sell Cliff Light Dust. The approved price is 120 to buy and 80 to sell. All nine ledgers show buy, sell, buy, a second supply cycle and a one-unit refill to eight. Each save left 840 coins. Cauldrons remain unlit. The test harness placed the player near the shop and walked the final two stops in the game, ran the full clerk duty and counter service, used Settings Save, stopped the origin and launched a separate browser offline. Sunveil needed the customer to walk three extra public aisle stops while the clerk returned to the stockroom. The helper call and three grounded positions are in the Sunveil archive. The first Flintstar counter failed cold restoration and was excluded. See placement-notes for the replacement checks and parked choices.

## Apply and verify

Set KIT to this folder and run from a clean detached game checkout at the commit above. Node 24.22.3 was used. All 84 core tests and three additional registry regression tests passed with no skips.

```sh
git apply --check "$KIT/Arcane-Retail.patch"
git apply --index "$KIT/Arcane-Retail.patch"
node scripts/ci/build-stage-cache-manifest.mjs --check
node "$KIT/check-sources.mjs"
```

The three separate source deltas B02-source.patch, B03-source.patch and B04-source.patch are an alternative for sequential intake starting at the same base. Arcane-source.patch combines these deltas. When using source deltas, regenerate the cache with `node scripts/ci/build-stage-cache-manifest.mjs`. Use a separate checkout for each historical playback build. Do not stack the combined patch and the deltas.

## Evidence

The full version, stock clerk, fixture count, route length, location, contract and proof hashes for every merchant are in source-pins.tsv. Each part has a review gallery, the source bytes, native pair and report, sealed installed manifest, two-session browser report, cold audit, ledger, workdays, receipt, and screenshots. The original Batch 01 ZIPs have their historical directory layout. The three batch sheets list exact files, hash values and fixture details. The handoff paths are relative to a directory containing all nine new jobs under jobs/. To prepare that directory, copy just the jobs folders from the new ZIPs. Keep other files from each ZIP in its own extracted directory.

For each new extracted part, run `node "$PART/paid-replay.mjs"` from the current patched checkout. For the full local projection, pass the three Batch 01 roots followed by all new part roots to `node "$KIT/combined-projection.mjs"`. The subset contains fifteen distinct receipts, six previously tracked and nine new. This is a local verification result and makes no assertion about the global pool total. The private stage hashes and exact source checks are in the comparison logs. The current receipt scanner checks Alpha membership, catalog collisions, prior Arcane exclusions and tracked proof files.

| ZIP | Bytes | SHA-256 |
|---|---:|---|
| Arcane-B01-01.zip | 5,958,051 | `d66e11d3654004ffdd144bb538c8b87211c03ef3d52b238cf3179fda134e11c3` |
| Arcane-B01-02.zip | 6,055,706 | `302aafd4638289fb763f406cf1f8a4d78efb5d80e69cf17cb934cdf87acc6d34` |
| Arcane-B01-03.zip | 6,806,170 | `efd3314fe0991168cb95298aae041dbee7bef5c4fd4342271779f47a3d7d6ea8` |
| Arcane-B02-01.zip | 2,934,473 | `952b96a4e043ec09d7a252022ffb526e5bfdf605b0d07aa8310b1f9dd298fbe3` |
| Arcane-B02-02.zip | 2,725,897 | `fffda3d78d45c95dedd0e8ffecca824c005adc47e5f500c82fd4eb9bb8a21d4a` |
| Arcane-B02-03.zip | 2,909,332 | `8903d4b6ac2e5d32fd89bb1bed67d6be2c495796829195e4d3e28dca125345cb` |
| Arcane-B03-01.zip | 1,374,917 | `c5fffbc4aa38bf8d54f81d288eb0f27ba23f2b04b784e5e753a9c02e34ebfd88` |
| Arcane-B03-02.zip | 1,326,752 | `8092c54afc3da57bc050ba6ee28bb79403f899d138daf3bc401f4d5f4b5283ff` |
| Arcane-B04-01.zip | 1,437,036 | `e01aa8071b756c768d984a4c99ba82b5c9621d0e6f00fa67fb9832b630a0f654` |
