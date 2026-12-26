# Four historical placement conflicts and one control

Run `node "$REPORT/collision-fixtures/read.mjs"` from a checkout of `c024e1a15ee39fdbef1454ff962de21c993bd118`. The script reads the pinned Git blobs and uses the game's placement stage decoder. It checks each pair for consecutive placement and paving, a pristine base, matching native report and exact identity. All nine original plots have turn zero. The comparison uses unrotated half-open extents, with no assumed setback or extra reserve. These are historical geometry observations. Nothing here books a site, assigns ownership, or grants placement authority.

| Candidate | Reference | Seed and region | Shared XZ span | Shared above-floor coordinates |
|---|---|---|---:|---:|
| Moonmoss | Moonweave | 1417612859, -6, -11 | 53 × 40 | 5,608 |
| Forest school | Forest civic hall 03 | 167826651, 0, 1 | 53 × 49 | 802 |
| Snow school | Snow hall first proof | 1417612859, 18, -5 | 70 × 66 | 1,376 |
| Snow hall | Frostharbor | 27051, 2, 9 | 81 × 68 | 6,718 |
| Snow hall | Small Snow forge | 27051, 2, 9 | None | 0 |

The forge control is 84 cells away in X. Sharing this region alone does not establish physical overlap. Across all five comparisons no exact paved blocks coincide. The Forest school and civic hall road courses share an unpaved endpoint at [313,7,1048]. Moonweave's three pavers fall inside Moonmoss's bounding volume.

The JSON includes the full source versions and unrotated dimensions, origin, turn, site ID, seed, generator, source contract digest, pair and native filenames with SHA-256, placement and paving SHA-256, and reference receipt paths. The two stage strings are the `placement` and `paving` properties of each pair file. The compressed approvals provide dimensions for admitted sources. The committed first-proof ledger provides the remaining dimensions. Frostharbor's installed report pins the scoped pair, whose stages match its catalog site receipt.

`road` contains the exact ordered saved pavement voxels. `roadCourse` contains the recorded walking coordinates, which include endpoints. The forge native report gives its approach and five paved cells but no full road course, so that field remains null. `approach` records the native entrance course as reported.

`sharedRecordedCells` counts distinct positive base edits and explicit Pack 2, Manual 1/4, Pack 3 and Pack 5 coordinates in both placement images. It includes any common positive terrain edits. `aboveFloorSharedCells` further requires a coordinate inside both source volumes and above both origins. These counts exclude air edits and do not expand furniture anchors into guessed collision boxes. The supplied example in each positive case satisfies the stricter test.
