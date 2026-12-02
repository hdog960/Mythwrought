# Unified Master Builder catalog

Business Codex holds the eight Builder partitions under the [ownership transfer](https://github.com/hdog960/Mythwrought/issues/507#issuecomment-7346588185). The predecessor branches and original allocation labels remain historical provenance. The [source manifest](inherited-source-manifest.json) records their exact commits and trees, the original and latest checkpoint IDs, and the Git blob from which each file was imported. The [Master Builder Session 58 reservation](https://github.com/hdog960/Mythwrought/issues/507#issuecomment-7263637774) is preserved for its three medium city walls. The Master branch ends at Session 57. The published Session 58 record establishes a conditional reservation for those IDs.

The [ownership ledger](ownership-ledger.json) represents the entire 3,030-slot roster with zero overlapping successor partitions. The latest predecessor checkpoints report 2,770 classifications. The normalized evidence records 2,341 reported source identities, 418 provisional identities, 258 unresolved identities, 10 reserved, two contested and one quarantined. A source pointer is a historical lead until its exact module and producer output have been checked. The ledger carries original IDs and any recorded variants that map to the same slot.

Run `python tools/building-pool/reconcile-ownership.py --check` from the repository root to verify that the ownership ledger matches the inherited source records. The generator checks the original category quotas, the eight successor partition sizes, the full 3,030-slot union, ID uniqueness and the published classification totals.

The inherited files retain their original paths and blobs. Qualification and CIV DEV admission require separate evidence tied to the effective geometry version.

## Building and placement interfaces

The catalog indexes the ownership ledger once. `get(canonicalId)` and `query({ biome, category, size, settlement })` return metadata. `inspectBlueprint(id, version)` retrieves source geometry for development. `loadBlueprint(id, { settlement, version })` returns geometry only for the exact version and settlement type recorded in its admission. The source loader imports producers on demand. The catalog deduplicates concurrent requests for the same ID, bounds concurrent decoding and releases its reference to each decoded blueprint after the request.

Instantiate the catalog with `createBuildingCatalog(ledger, { sources, admissions, loadSource })`. Use the ownership ledger, the recovered source records, and `loadInheritedBuilding` for the current development catalog. Source and admission records are trusted, versioned inputs supplied by the catalog owner. The current catalog has no settlement admissions.

`planPlacement(id, request, world)` evaluates admitted placement metadata. The request identifies the settlement classification, exact version, voxel origin and clockwise quarter-turns. CIV DEV supplies independent world queries for the natural surface, spatial clearance, entrance accessibility and road connection. Clearance bounds use exclusive maxima. Foundation output is a list of vertical fill ranges between bearing terrain and the blueprint base, within the per-building depth, slope and total fill limits. Commit geometry and fill against the same world revision and reserve the checked clearance through the existing world owner. The catalog exposes a read-only plan and leaves world transactions to CIV DEV.

The [4A recovery evidence](recovered-state-knowledge.json) records 17 published source compilers and their actual schema results, totaling 378,136 occupied cells. It carries the immutable source blob and producer export, dimensions, room count and valid navigation positions. Geometry tests replay the evidence locally. The terrain tests use an isolated fixture. Production collision, structural load, visual captures, native world traversal, device acceptance and representative settlements remain open.

Run `node --test tests/unified-building-catalog.test.mjs tests/unified-building-placement.test.mjs` for the focused checks.
