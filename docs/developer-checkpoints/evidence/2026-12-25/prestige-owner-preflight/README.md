# Prestige placement handoff for Root and Dot

Base commit c024e1a15ee39fdbef1454ff962de21c993bd118. Node 24.22.3. The patch changes placement tooling and tests only. The included native pair was generated on the clean base. Revision 953 was checked afterwards. Its receipt is reproducible byte for byte. The queue has since advanced. No reservation was made.

## Moonmoss

| Field | Evidence |
|---|---|
| Source | r1:inn:enchanted-forest:medium:003 |
| Version | bc8e083693ff6c3151889431db7858108263e7d70d89c2f58503cad938908cca |
| Builder | adcdef7351e4c18a0129c50624cad4f7889e828b |
| Preserved first site | 2131249359:-2:2 |
| Excluded second site | 1417612859:-6:-11 overlaps Moonweave |
| New native second site | 27193:-55:44 at [-41927,9,34170], turn 0, size 65 × 12 × 59 |
| Road | Three new pavers and two retained endpoints at X -41917, Z 34163 through 34167 |
| Native pair SHA-256 | 69c77aeff610b06ad63647d8029bb59dc61afccec7282f611bfd9fdc637b077d |
| Revision 953 | pending-root-reservation, zero conflicts or unresolved hits for this pose |
| Measured lot | 10.325 s cold open + 0.448 s site survey + 1.334 s lot scout + 49.039 s native wall = 61.146 s |
| Source preparation | 9.562 s once before scouting |

See moonmoss/moonmoss-handoff.json for command provenance, intrinsic source, builder, stage and file pins. The 21.687 s receiver time is included in native wall time. The pair and its consecutive stages are in moonmoss/lot05/result/plan. The first job and four previous replacements were left intact.

## What changed

Standalone terrain and frontage checks could select a valid plot that another source had already claimed. The rankers now accept a revision and pinned owner inputs. They check rotated source footprints, saved pavement and recorded road courses by seed. Two disjoint plots can share a region. The worker and handoff check use the same owner rules. On recheck, a new conflicting owner yields late-owner-overlap. Renewal requires the exact same active stage evidence. The checks confer no placement authority.

The derived owners953.json covers 252 authenticated review sites and 103 additional matched rows. It includes 89 retained road courses. The original export stays with Root. Historical prospects, failed attempts and unknown hints do not create occupied plots. A possible intersection with an unresolved turn goes to review. Missing road evidence remains unknown. Only Root can verify current ownership and atomically compare the revision at intake.

Four historical collisions and a disjoint control are documented in collision-fixtures. At 27051:2:9 Snow hall overlaps Frostharbor in 6,718 above-floor coordinates. The small Snow forge has an 84-cell X gap and no recorded road intersection. The old site remains excluded.

## Verification

Set REPORT to the absolute path of this unpacked directory and SNAPSHOT_953 to the original export. Run from a clean isolated checkout of the base commit. The verifier reads archived evidence without rerunning any job.

~~~sh
(cd "$REPORT" && sha256sum -c SHA256SUMS)
git apply --check "$REPORT/owner-preflight.patch"
git apply "$REPORT/owner-preflight.patch"
node "$REPORT/verify-953.mjs" "$SNAPSHOT_953" "$REPORT/owners953.json"
node --test tests/civ-prestige-owner-claims.test.mjs
bash "$REPORT/run-tests.sh"
~~~

All new tests passed. The broader suite passed 43 of 44 with no skips. The Mountain Village detour test accepts a straight lane and then requires a turn. The same assertion fails on the clean base. See tests.log and detour-base.log.

## Read-only intake

From a patched isolated checkout whose HEAD matches the fresh export's registry commit, provide the current revision, export and independently supplied SHA-256. This collects the matching archive and rechecks the pinned Moonmoss pair against the original receipt.

~~~sh
bash "$REPORT/recheck.sh" "$REV" "$SNAPSHOT" "$SNAPSHOT_SHA256"
~~~

Exit 0 means pending Root review. Exit 2 means overlap or unresolved geometry. Other failures include inconsistent evidence, stale revision or wrong commit. Compare with the live revision again at reservation. A changed revision requires fresh inputs.

For other lots, collect the archive with the same three inputs and supply all five flags to prepare-initial-prestige.mjs or audit-original-city-service-terrain.mjs. Keep these files read-only throughout the run. Omitting all flags preserves legacy behavior and supplies no queue check.

~~~sh
node tools/civilization/check-prestige-owners.mjs collect "$REV" "$SNAPSHOT" "$SNAPSHOT_SHA256" > "$PAIRS"
sha256sum "$PAIRS"
~~~

Use --queue-revision=REV, --owner-snapshot=PATH, --owner-sha256=SHA256, --owner-pairs=PATH and --owner-pairs-sha256=SHA256 with the corresponding values. Keep the existing per-lot deadline and all terrain and protection checks.
