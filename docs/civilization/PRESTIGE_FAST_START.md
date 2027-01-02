# Prestige operator guide

Use the normal native and installed runners for their existing building families. Their shared terrain, owner, qualification, dependency and visual routines pick up the edits directly. The new batch screen is a separate, read-only step between native planning and expensive installed work.

## 1. Check the build and choose source versions

Run from the root of the current game checkout.

```sh
node tools/civilization/prestige.mjs doctor
node tools/civilization/prestige.mjs inventory > pending.json
```

The doctor verifies the offline shell, every listed asset, the compressed catalog, the approval ledger and the matching pins. It reports counts from that directory. A private staging tree may include a temporary row. Only the official ledger at the production revision determines admissions.

Use the pending row's `sourceVersion`. The `frozenVersion` is the historical census entry. A null current version means that the resolver cannot verify a replacement and the original needs review. These are IDs and version references. Eligibility alone says nothing about job readiness or available placement evidence.

## 2. Keep rare work out of the installed run

Run the normal family-specific source, lot and native tools. Keep each candidate's unchanged source, exact contract, placement and paving pair, and native report together. For early source-only diagnostics, import `screenSource(payload, payloadSha256)` from `tools/civilization/prestige-source-check.mjs`. It checks supported authored voxel roofs and armorer module roofs. The armorer check also tests floor contact under perimeter walls. Unknown shapes and unsupported schemas need the matching specialist. Source edits need their own version approval.

Use the installed machine for work that requires it. Before launching, list the candidates in one job file in priority order. Paths in this format are relative to the job file. Here `shop-A2` is a backup first site, and `shop-B` must be in an independent world. For a one-site job use just the first inner array. Repeat groups for other buildings, up to 256 per run.

```json
{
  "queueRevision": 1960,
  "claims": "current/claims.json",
  "pairs": "current/owner-pairs.json",
  "groups": [
    {
      "key": "shop",
      "source": "shop/source.json",
      "contract": "shop/contract.json",
      "requireCanonicalHealthPreflight": true,
      "sites": [
        ["shop-A", "shop-A2"],
        ["shop-B"]
      ]
    }
  ]
}
```

Replace the example revision and files with the current matching inputs. Each site directory supplies `native-pair.json` and `native-report.json`. For custom names use an alternative such as `{"pair":"A/pair.json","native":"A/report.json","camera":"A/plan.json"}`. An existing exact self review can also supply `claimSha256`, or `previous` for a pinned prior pending review. Never mix differently self-excluded owner snapshots. A complete shared snapshot and matching archive are required.

The default source version is the digest of the parsed blueprint serialized by the game. For mapped producers or compiled versions, supply the frozen Builder record as the group's `original`. Compiled records also require the independently pinned full `payloadSha256`. The screen verifies the producer and compiled signature. For an isolated compiled-stage recheck only, the top-level boolean `compiledStage` permits reinspection of an identical local catalog addition. It cannot override another version or authorize anything.

```sh
node tools/civilization/prestige.mjs screen job.json > result.json
```

The short form records the files it sees. To compare against an independently pinned request, pass its SHA-256 as the next argument and put the expected `manifestSha256`, `snapshotSha256`, `archiveSha256`, group `sourceSha256`, and each relevant file's SHA-256 in the JSON. Raw file pins are distinct from parsed payload versions. The fully pinned `prepare` command remains available to automated callers. Use schema `mythwrought.prestige-prepare.v1`, `manifestSha256`, `owners` with queueRevision, snapshotSha256 and archiveSha256, and the group format from PRESTIGE_OWNER_BATCH.md with `source` and `sourceSha256` added per group. Pass the five owner flags from that guide. Fully pinned paths use the process working directory.

## 3. Act on the first specific failure

| Result | Operator action |
| --- | --- |
| Exit 0 | Read each group. Existing entries may be skipped. A nomination still needs the receiving writer's live check. |
| Exit 2 | Read held groups and their diagnostics. Keep unaffected nominations for independent rechecking. |
| Exit 1 | Discard the run. Repair the invalid input, mixed build or missing file before retrying. |
| requires-current-alpha-source | Obtain the expected approved version before spending more time on terrain or cameras. |
| perimeter-wall-gap or roof refusal | Inspect the reported coordinates against the authored source. Never patch a frozen original in place. |
| overlap or unresolved owner | Try the ranked alternatives or refresh the ownership evidence. The batch commits no reservations. |
| no-independent-second-seed | Supply a second world with a different seed. A different region on the same seed cannot count. |
| replan-camera-only | Regenerate the plan against the same verified lot if still valid. Check the new camera and actor columns with the current owner projection. |
| specialist-required or plan-required | Use the specialist role checker or camera planner before dispatch. Both are pending work. |

A one-site selection is a job nomination. A two-site selection also supplies a seed plan. First complete groups win conflicting columns. A failed group leaves no partial reservation. This screen checks ordinary single-plot native reports with exact public approach evidence. Use the existing specialized routes for shared cohorts, custom native formats, construction recipes from other sources and special workday roles.

## 4. Resume only what is still current

The existing dry-run entry point in a Git checkout continues to accept the original candidate format. Give each worker its own journal and report. Repeat the same command after interruption.

```sh
node tools/civilization/prestige-batch-dry-run.mjs candidates.json run.jsonl report.json --poses=3 --attempts=3 --ms=90000
```

Provide the existing `--site-harness=MODULE` and relevant `--site-input=FILE` arguments for site work. Without a harness this command can only screen evidence. The journal uses one writer, checks new records for corruption, recovers a torn final line and invalidates downstream results after an upstream change. The new key scheme recomputes older entries once. The dry-run budget is checked between attempts. The existing 90-second lot deadline and five-minute overall Prestige search budget remain separate. A dry-run report is replaced atomically on success. Never reuse a report after an error.

## 5. Finish with real evidence

Use a freshly staged build and refresh all altered dependency pins, owner checks and signed launch records through the existing process. Verify actual player health, road and door access, workday and trade where applicable, complete visible coverage, renderer health, Settings Save, offline cold recovery and the writer's final checks. Keep the original rollback copy. A tool result never grants gameplay, custody, reservation or admission credit.

Measure active time from assigned work through official admission. Keep waiting time separate only when it was logged. Report every result over ten minutes with the slow step and the exact refusal. The supplied timings measure isolated computations.
