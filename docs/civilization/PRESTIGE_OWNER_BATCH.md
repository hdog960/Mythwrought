# Check Prestige reservations together

Run the owner screen before opening an installed browser. Give each building one or two site slots and order each slot's alternatives by preference. Put older or higher-priority buildings first. Paths are relative to the current working directory. Each file pin is SHA-256 of the exact bytes. The program also verifies the parsed placement contract against the native approach evidence.

```sh
node tools/civilization/check-prestige-owners.mjs batch batch.json "$BATCH_SHA256" \
  --queue-revision="$REVISION" --owner-snapshot="$CLAIMS" --owner-sha256="$CLAIMS_SHA256" \
  --owner-pairs="$PAIRS" --owner-pairs-sha256="$PAIRS_SHA256"
```

Use one current owner snapshot and its matching archive for the entire batch. Never combine candidate-specific owner exports with different exclusions. Keep the existing writer's independent queue, reservation and publication checks in place.

A two-site example follows. Replace the example paths and placeholder digests with the actual files and pins. For additional alternatives, append more reference objects within a slot. An exact archived first site can include its existing `claimSha256`. Rechecking a prior single-site owner observation requires both `previous` and `previousSha256`.

```json
{
  "schema": "mythwrought.prestige-owner-batch.v1",
  "groups": [
    {
      "key": "shop",
      "sites": [
        {
          "alternatives": [
            {
              "pair": "A/native-pair.json",
              "pairSha256": "<A pair digest>",
              "native": "A/native-report.json",
              "nativeSha256": "<A report digest>",
              "contract": "contract.json",
              "contractSha256": "<contract file digest>"
            }
          ]
        },
        {
          "alternatives": [
            {
              "pair": "B/native-pair.json",
              "pairSha256": "<B pair digest>",
              "native": "B/native-report.json",
              "nativeSha256": "<B report digest>",
              "contract": "contract.json",
              "contractSha256": "<contract file digest>"
            }
          ]
        }
      ]
    }
  ]
}
```

## Read the result

- Exit 0 means every group has a nomination. Exit 2 means at least one group is on hold. Invalid evidence or stale bytes abort the batch. Never use partial output from an error.
- A one-site group screens a single job location. A two-site group requires different world seeds and the same source, version and contract throughout. The selector tries later alternatives when the preferred location conflicts or has no independent partner. No partial site is held after a group fails.
- The first complete group wins a conflict with a later group. The selector respects input priority and does not rearrange earlier winners to maximize batch size. Slot and alternative indices start at zero.
- A rejection lists the relevant owner or earlier group, coordinates when available, and reason. Check unresolved evidence against the current writer. Retain valid role proofs separately. Never discard an exclusion or treat a historic self-check as a current reservation.
- Native checks cover the rotated lot, roads including retained ends, bidirectional approaches, changed terrain and supported construction banks. Fenced Manual 1/4 data uses the expanded primary and backup decoder. If it requires external recipes, supply the authenticated source resolver via the module API. A missing recipe stops the command.
- A nomination creates no reservation or admission. Recheck the selected candidate with the current writer, including any later camera and actor columns. Keep the normal role, rendering, save, cold recovery and publication workflow.

The asynchronous API is `screenPrestigeOwnerBatch(manifest, ownerFileOptions(args), {resolveSource, inspectCandidate})`. The third argument is optional. A probe receives `{ref, record, read}` for clear candidates only. Use `read(path, sha256)` so extra evidence is checked again on delivery. Return `{reason, details}` to withhold a candidate or `{summary}` to include a precheck result. Matching references share one result for the life of that batch only.

## Verify locally

```sh
node --test tests/prestige-owner-batch.test.mjs
node tools/civilization/benchmark-prestige-owners.mjs "$TRUSTED_PREVIOUS_CHECKOUT" \
  "$REVISION" "$CLAIMS" "$CLAIMS_SHA256" "$PAIRS" "$PAIRS_SHA256"
```

The benchmark imports the original module from a trusted separate checkout. It generates 25,000 rectangle probes and 200 shifted candidate reviews on the seed with the most archive entries. It alternates builds, compares every response and reports the median of three runs per build including index construction. These timings exclude file loading, browser gameplay and publication. They measure just the owner screen.
