# Pending original site eligibility

Run the developer check from the repository root.

```sh
node --test tests/civ-pending-original-site.test.mjs
```

The test reads the tracked v1158 native draft and the tracked no-fireplace Mirage source. It verifies the archive, source, placement contract, and candidate metadata pins. Its Desert Village at seed 2131249359, region [0,-3], is an installed control used here only for metadata.

Call `inspectPendingOriginalSite` in a read-only developer host with these inputs.

- `site` and `generator` from an authenticated stock descriptor, and `candidate` from verified pending source metadata with its exact authored placement contract and applicable settlement classes.
- `pins.siteSha256` for `JSON.stringify({ generator, site })` and `pins.candidateSha256` for `JSON.stringify(candidate)`. Take both pins from independent review of those exact JSON inputs.
- The stock `catalog`, its `residentCapacity` reader, and an `isCurrent` callback that checks the authenticated selection and snapshot. The default stock offer limit is 16 entries per slot. Pass the intended survey limit as `candidatesPerPlot` when it differs.

The result concerns metadata for the seeded building count. Pending originals contribute zero resident credit and cannot stand in for the only approved source of a mandatory function. A later native survey must establish actual footprint fit, entry, connected roads, protection, and stock role behavior.

| Advisory state | Interpretation |
| --- | --- |
| `metadata-eligible` | One deterministic priority roster included the pending original and retained approved capacity and mandatory functions. |
| `pending-not-offered-in-prioritized-roster`, `incomplete-prioritized-roster` | The greedy stock ordering reached this result within the offered list. Other rosters and physical feasibility remain untested. |
| `pending-would-replace-mandatory-approved-function`, `insufficient-selected-approved-housing` | The chosen roster loses an approved mandatory function or enough approved beds. This describes the chosen roster. |
| `insufficient-settlement-functions`, `insufficient-settlement-housing`, `insufficient-eligible-buildings` | The supplied catalog and capacity readers cannot meet the stock metadata requirements at the seeded count. |
| `stale-input`, `unverified-stock-descriptor`, `unverified-pending-original` | The live selection or an independently supplied pin failed. |
| `unmatched-original-metadata`, `existing-production-source`, `incompatible-biome-class-or-size`, `missing-authored-road-entrance` | The candidate cannot enter this pending-only metadata check for the stated reason. |

Per-slot `pendingState` identifies a mandatory priority slot, an entry beyond the finite offer limit, an entry absent from the unlimited offer on that prefix, or a pending original selected earlier. The check reads metadata and returns advice. It grants no placement, save, catalog, or publishing authority.
