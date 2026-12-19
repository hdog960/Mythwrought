# Original Breakwater lower-fall visibility screens

The original v97 Lattice Sound profile places all eight lower falling water cells at X615 and Z505 from Y162 through Y155. Native readback sees air to the east and north and the original gneiss to the west and south. The bottom cell opens to air below. The initial [centered route screen](../breakwater-v97-stock-approach/lower-fall-bounded-refusal.json) found no clear original lower viewpoint around the upper crest.

The expanded local screen covered X575–640, Y138–179 and Z487–544, including the western rise. It checked 1,078 dry centered supports and 8,153 dry, body-clear eye positions, including offsets from each cell center. It found no sightlines to the original lower eight cells over 326,120 native fluid casts. The subsequent branch section requested more than the existing Pack 2 ray owner permits and aborted. The first local result and the failed boundary are preserved. [Retained transcript](first-wide-angle-result.json)

The corrected branch screen used 63.97m as its absolute limit. It found 81 supported points along the original Breakwater to Bastion bridge, 191 around Lattice Pillars and 267 around Sound Bastion. Sound Mesa contributed no poses within range. There were zero confirmed views of the original bottom across 2,428 native rays. This was a geometry screen of supported centered positions. [Corrected branch result](connected-branches.json.gz)

The final screen looked for original ground in the farther exposed east and north approach within the same supported fluid reach. Across 5,757 candidate columns and 360,022 bounded foot elevations it found no voxel-backed dry upper stance. A farther visual assessment remains open. The original terrain and fluid settings are preserved. [Exposed cone result](exposed-cone.json.gz)

The widened local process used `b080f864264b2c7752fb04e215fd19305ae87abd`. The corrected branch and exposed cone used `df063fa3feef5f6faa20186701865ef58c7cf4da` with Node 26.15.0. The branch took 15.378s and the cone took 21.973s alongside installed qualification. The prior upper-crest and current stock approach scopes retain their separate evidence.

```powershell
$evidence = 'docs/developer-checkpoints/evidence/2026-12-14/breakwater-v97-lower-fall-visibility'
Get-Content -LiteralPath "$evidence/lower-fall-connected-branches-screen.mjs.txt" -Raw | node --input-type=module - FRESH_BRANCH_REPORT.json
Get-Content -LiteralPath "$evidence/lower-fall-exposed-cone.mjs.txt" -Raw | node --input-type=module - FRESH_CONE_REPORT.json
```

The archived expanded angle script retains the failed branch parameters to reproduce the first failure. Run the corrected branch script for an accepted native query.

## Additional valid view range

The verified native long-view correction `306e06200bef8677b98d70323c28db395aeaca66` makes the 80m visual survey operate through the original bounded fluid selector. A separate screen examined only the new 63.97–79.97m interval within the renderer's existing four-section range of the original bottom. It found 791 supported centered stances and no bottom sightline in 3,136 valid rays. It completed in 7.500s and preserved exact terrain and Pack 2 state. The longer-range scope does not include a lower-fall capture. [Raw added range result](extended-stock-view.json.gz)

```powershell
Get-Content -LiteralPath "$evidence/lower-fall-extended-stock-view-screen.mjs.txt" -Raw | node --input-type=module - FRESH_EXTENDED_RANGE_REPORT.json
```

Raw extended range SHA-256 `481b345533258a77695890c2f1eebef269104615c1b09e8635c3008c7dc69acb`.
