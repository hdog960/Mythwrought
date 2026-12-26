# Snow watchtower 2 bearing review

Detached Mythwrought 6e080634ee4433be6e420727e7733137f9a4cfc1, Node 24.22.3 and unmodified StoneBuilder adcdef7351e4c18a0129c50624cad4f7889e828b, tree 37724a4ae58188243c8482dc97f36ba1cdc39b37. Both audits used fresh native Town inputs in separate disposable worlds. The two controls use different regions on one seed. They carry no queue reservation or site credit. No live browser, player Save, publication or change to the originals.

## Evidence

The approved overlay already assigns the correct Moonwoven finish. The prior receiver selected the coupled floor, wall and deck path only for Large 2. Ordinary Pack 5 therefore checked the other sizes against Wind Sandstone and refused their first stone-backed floor. Source data are authenticated with the Builder catalog and Git pins. The Small producer blob is 7007760e21a76443101602823af0285564419ffa and the Medium producer blob is d8f50ee663bf94eb538eb31a341fbce615bb4174.

| Snow 2 | Envelope | Authored stone | Floors over stone | Roof cells over air / wall | Continuous piers | Deck Y | Inset X/Z |
|---|---|---:|---:|---:|---:|---:|---|
| Small | 25 × 25 × 30 | 628 | 606 | 284 / 54 | 50 | 11 | 3 / 11 |
| Medium | 35 × 30 × 45 | 1,269 | 1,237 | 568 / 75 | 71 | 16 | 3 / 14 |
| Large | 51 × 33 × 58 | 2,041 | 2,003 | 969 / 95 | 91 | 19 | 3 / 16 |

Each deck grows through full-face connections from all continuous Pack 1 wall columns. Four interrupted columns per tower are excluded. Inset levels 2–4 rest on a floor and one another. Each first mount checks the exact north-facing source, roles and original bearing cells. Replacement keeps the previous profile and origin. Reconstruction without a source label requires the complete translated mask and real support. Multiple towers in one draft are refused. Ordinary tiles retain their existing backing rule. No edits to geometry, entrances, finish, renderer, limits or saved format.

The authenticated inventory covers all 75 watchtowers. Only Snow 2–5 use pack5:081. Snow 3–5 share the construction pattern but currently fail the earlier verified-material-and-orientation gate. Their Large counts 4,149 / 5,613 / 5,834 also exceed the unmodified 4,096-row cap. No eligibility was added for them. See roster.jsonl, structure.log and snow-family.jsonl.

## Fresh native checks

| Size | Seed and region | Origin | UTC on 2026-12-26 | Wall | Entry to lookout |
|---|---|---|---|---|---|
| Small | 27451 [-5,10] | [-3478,7,8008] | 08:20:49.438–08:21:31.212 | 41.764 s | 61 points |
| Medium | 27451 [-11,-12] | [-8204,10,-8906] | 08:20:49.437–08:21:44.105 | 54.659 s | 90 points |

Both report native-placement, five road cells, all eight public approach points each way, saveUnchanged true and productionQualified false. Timing includes native world creation. Each unmodified pair was opened by the stock stage reader. readback.jsonl records the actual pair and both stage hashes. This is an offline structural check, without a live rev1015 owner snapshot. Keep Root's actual ownership, installation and qualification requirements.

## Independent review

In a separate clean checkout of the exact commit set KIT to this extracted folder and BUILDER to the frozen Builder checkout. Run from the Mythwrought root.

    (cd "$KIT" && sha256sum -c SHA256SUMS)
    git apply --check "$KIT/6e080634e-snow-watchtower-bearing.patch"
    git apply "$KIT/6e080634e-snow-watchtower-bearing.patch"
    export BUILDER
    node --test --test-reporter=spec tests/civ-snow-moonwoven-structure.test.mjs tests/civ-reviewed-moonwoven-floor.test.mjs tests/civ-variant2-watchtower-lookout.test.mjs tests/pack5-exact-brick-roof-plan.test.mjs
    node --input-type=module - "$KIT" < "$KIT/check-pairs.mjs"

The tests remove real stone below both a pier and a non-pier floor, break a wall, change rotation, displace a deck cell, remove inset cells and attempt a source change. They check rollback and independent reconstruction. The pair reader never launches a new lot. The two original native command lines are preserved in small.log and medium.log for provenance only. Rebuild the normal runtime asset seal on integration.
