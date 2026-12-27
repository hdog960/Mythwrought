# Lane 08 · Agricultural inspection records

Seven of eight approved originals have one installed site with the original workday and visitor receipt restored offline. The eighth, Sunshear, remains on terrain and rendering hold. This is a detached candidate for Root’s independent review. The base is development `15a1da0add3900df17bd384ed09ab37e6627fcd4` at #610 and the reported queue revision is 1163. No change was pushed. Root retains reservation and publication authority. No pool credit or two-site qualification is claimed.

## What changed

Hunter’s 11:20 PM CST decision covers eight exact original versions. A clerk inspects the first #172 table, carries notes to the second and presents records to visitors. The stock workday owner saves the latest completed circuit and the visitor’s acknowledgment together with the worker’s movement. The visitor must be grounded on the public cell with the actual clerk present. There is no trade, item creation, harvest, livestock action or change to unrelated fixtures.

Five buildings retain their existing worktables. Glimmerroot, Skyterrace and Bridgefrost each substitute exactly two inert furnishing cells. The authenticated source, placement index, location, support, purpose, orientation, clearance and disabled mechanics are checked. The original blueprint digest stays unchanged. Bridgefrost retains both north openings and its connected interior gallery. The sampled public route uses the west opening. See `checks/inv1163-fixtures-evidence.json`.

## Evidence and limits

- `batch.json` lists each exact ID, version and contract digest. Each completed site has a typed receipt and a local verification file. `owners.json` preserves the owner footprints and full road coordinates for Root. Historical exclusions came from the pinned checkout, earlier attempts and supplied context. The live reservation register was unavailable.
- Each private install used an authenticated pristine Town bank, its own native placement and consecutive paving, and a stock candidate-only catalog. The private writer’s temporary entries enabled local testing. Each of the 14 table observations captured a grounded actor within 0.12 blocks of the prescribed stance. There are no production admissions in the patch. No prior worker session was used as the installed proof for a new ID.
- The installed runner teleports only the visitor using the stock test arrival helper during warm and cold observations, observes the real worker through a full cycle, presses the acknowledgment button, and uses Settings Save. It stops the HTTP origin and verifies connection refusal, reopens a new Chromium process offline and checks the workday bytes, visitor receipt, ledger, original fixtures, road, ownership and cache. In Bridgefrost two creature encounters returned the visitor to spawn. The runner brought the visitor back to the same public cell and recorded those returns. It never advances a worker clock or grants a transaction. The ledger contains only placement and road entries. `counter.png`, `confirmed.png`, `saved.png` and `cold-counter.png` are raw captures.
- **Observation limit** — Remaining at the counter alone did not complete the Slatefern and Sleetgrove visits. At Slatefern the clerk never appeared from that view. At Sleetgrove the return presentation stalled near the streaming boundary. For these long interiors the aisle runner uses reachable original floor cells so a visitor can observe the route and then join the public table. Its observer positions are in the installed report. No terrain, lot, save bank, worker position, resident test or streaming limit changes between these observations. Initial failures are retained under `checks`. Glimmerroot’s initial reader looked for a Pack 2 brace on the manual layer and stopped before the shift. The successful reader checks its block and the original Pack 2 rotation.
- The daytime browser builds use three sealed manifests. The original group and the worktable replacements were built before the extra Bridgefrost road-lane guard. Bridgefrost was built separately with it. The verifier checks the preceding hill file, authenticates the exact difference to the supplied patch and checks the installed manifests for their actual build. `runners` contains original launcher bytes for provenance. Only the read-only check below is needed.
- Every accepted lot finished inside the original 90-second supervisor budget. Earlier terrain refusals and the timed-out Vesperroot prospect were excluded. Vesperroot and Starpetal share the generated settlement name Moonbridge but have distinct regions and coordinates. No registration is inferred from a settlement name.

## Sunshear hold

`r1:greenhouse:desert:small:004` has a source-bound role and passed the controlled fixture and movement checks. Native placement failed at `[103146,9,100214]` with **936,960 bytes** in upper section `sky:6451,6264,0` against the **884,736-byte** limit. It has no installed receipt. The advisory static screen found no viable lower alignment at Y2–17. Four roof alignments passed the static screen at Y18–19. A terrain sample of 13,035,600 candidate origins found no viable high Town pad. The best sampled fill estimate alone was about 55,415 edits against 40,960. These samples cannot rule out every possible site. Resume with a new high, sufficiently flat primary desert Town matching the listed phases, or an independently approved stock renderer change. Keep the original greenhouse, roof, clearance and budget intact. See `holds/sunshear` for measured native failure and separately labeled screening data.

## Verify without gameplay

Use a clean detached checkout of the pinned revision. The local Git object store or its authorized remote must supply the stock Snowbarley bank. With Node 24 and the extracted bundle as working directory, set GAME to the absolute checkout path.

```bash
sha256sum -c SHA256SUMS
git -C "$GAME" -c core.whitespace=cr-at-eol apply --check --whitespace=error "$PWD/Lane08-inspections.patch"
git -C "$GAME" -c core.whitespace=cr-at-eol apply --whitespace=error "$PWD/Lane08-inspections.patch"
node runners/recheck.mjs "$GAME"
```

The read-only check validates saved evidence, including wrong-version, wrong-table, wrong-floor, foreign-stage and changed-companion rejection. It does not launch the game. The separate test command and exact archive limitations are in `checks/test-scope.md`.
