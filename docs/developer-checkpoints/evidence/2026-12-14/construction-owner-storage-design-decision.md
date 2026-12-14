# Construction owner capacity and the smallest storage decision

## Existing authority

Pack 3 has a **4,096 placed-cell limit per seed/world**, plus a 400,000 JSON code-unit limit per serialized v1 overlay. The readiness contract explicitly retains the global count when adding section indexes. The controlled-continuation directive preserves that bound, the 12,000 vertices, 432,000 bytes and 24,000 raw input vertices per individual section, atomic writes and previous-good recovery. The live owner creates one seed-bound overlay, validates both storage limits before accepting any recovered entry, retains exact source pose and material, and indexes the same placed entries for collision and rendering. [Pack 3 readiness](../../../PACK3_FIVE_PACK_READINESS.md) [Controlled continuation](../../../DEVELOPER_EFFICIENCY.md) [Pack 3 owner](../../../../src/builder-assets/pack3-runtime.mjs)

Manual 1/4 has a **2,048 placed-cell limit per world**, plus a 500,000 JSON code-unit limit per saved v1 primary. The native layer rejects an oversized count before restoring any cell and relies on its existing per-section shape and GPU validation separately. The Civilization critical path repeatedly records this as the inherited world limit. Its historical census identified 382 pending original non-wall modules exceeding the full-world count individually. That census measures the affected workstream at v1214. [Manual 1/4 layer](../../../../src/builder-assets/manual14-layer.mjs) [Civilization critical path](../../../civilization/PRODUCTION_CRITICAL_PATH.md)

Both write authorities retain seed-specific primary and previous-good bytes, check the preceding generation during write and readback, and preserve a competing writer when a rollback cannot be verified. Settlement recovery also checks the exact multi-owner write prefix and pairs that physical record with its existing receipts. The reviewed authored terrain index already supplies source-pinned scalar block runs. Its proof refuses an existing Pack 3 overlay and still places Manual 1/4 through its ordinary mutable layer. It supplies no lossless shaped construction stream. [Shared paired save](../../../../src/persistence.mjs) [Settlement save and recovery](../../../../src/civilization/placement-save-repair.mjs) [Authored terrain index](../../../../src/civilization/reviewed-authored-terrain.mjs) [Placement proof](../../../../src/civilization/reviewed-authored-placement-proof.mjs)

## Exact source and wire evidence

The audit authenticated the two Builder geometry versions once each against Builder head `adcdef7351e4c18a0129c50624cad4f7889e828b`. It copied every original roof coordinate, symbolic material and authored yaw into the existing v1 field order. The roof rows below are **wire projections** using the exact original shape data and the documented translations. They are deliberately refused by the live owner before any resident mutation. Local, four-digit and five-digit columns use offsets `[0,0,0]`, `[1000,10,-1000]` and `[10000,10,-10000]`. The roof translations measure representation cost and do not establish natural placements.

| Exact source | Whole-seed count | Local v1 UTF-8 bytes | Four-digit v1 UTF-8 bytes | Five-digit v1 UTF-8 bytes | Native result |
| --- | ---: | ---: | ---: | ---: | --- |
| Mistglade Forest stable `r1:stable:enchanted-forest:medium:003` | 4,648, over by 552 | 343,432 | 362,656 | 371,952 | Count refusal at all three projections |
| Riverglass Temperate house `r1:house:temperate:large:020` | 5,080, over by 984 | 370,222 | 396,396 | 406,556 | Count refusal below the byte threshold and a byte refusal at the five-digit offset |
| Exact Sunford City and second Desert Town Manual 1/4 union | 2,135, over by 87 | 188,985 at the original absolute world coordinates | | | Native count refusal before restore |

The native Manual 1/4 archives individually hold 1,148 City shapes in a 101,077-byte primary and 98,047-byte previous-good copy, and 987 Town shapes in an 87,992-byte primary and 86,776-byte previous-good copy. The archives use the same seed and generator, different regions, and independent prior terrain histories. All 2,135 exact native Manual 1/4 anchors are disjoint. The measured union preserves every archived row and proves simultaneous shape cardinality. It does not prove a merged world terrain or newly admit either stage. [Exact same-seed scope](ordinary-desert-same-seed-manual14-capacity.md)

The runtime limits compare string code units. These projections only use ASCII, so their UTF-8 byte and code-unit counts match. Browser storage accounting, expanded JavaScript memory and physical iPhone performance each require their own evidence. Gzip measurements in the raw report explain transport cost only. Lower wire bytes leave the count contract unchanged.

## Residency and original renderer gates

Window counts below refer to shaped coordinates over all vertical sections in a square of native 16-block horizontal chunks. The roof audit enumerates all 256 distinct X/Z alignment offsets while keeping exact source orientation and relative geometry. For each offset it measures the densest possible window anywhere in the source. The Manual 1/4 union uses its archived signed world coordinates.

| Scope | Densest 3×3 window | Densest 5×5 window |
| --- | ---: | ---: |
| Mistglade Forest stable | 1,889–2,210 | 3,767–3,817 |
| Riverglass Temperate house | 2,171–2,256 | 4,308–4,848 |
| Exact City and Town Manual 1/4 union | 812 | 829 |

Every 5×5 alignment of Riverglass requires more than 4,096 original roof cells alone. A 3×3 window is a promising local query size, with room for boundary neighbors and edits still to measure. It does not set a new streaming radius or acceptance rule. A resident architecture has to cover physical collision, ray targeting, navigation, supports, upper geometry and simultaneous settlements instead of treating cells outside its window as empty.

Independently, the existing roof renderer's optimistic per-section lower bounds are 73,776 raw input vertices, 17,808 indexed vertices and 788,640 bytes for Mistglade, and 43,788 raw input vertices, 11,036 indexed vertices and 484,872 bytes for Riverglass. The section proof already grants every rotation and contact mask. Both exact source versions still fail inherited renderer thresholds even if transport succeeds. [Prior measured renderer lower bounds](original-oversized-pack3-section-and-residency-refusals.json)

## Decision envelope

The smallest proposed exception is a **source-backed authored placement class for one reviewed world**, with legacy v1 owning the same live edits and retaining its original limits. The original requirements conflict only if more original shapes must coexist than today's whole-world owner is allowed to represent. A content exception therefore requires creator authorization for immutable authored shapes to exist outside the legacy lifetime count while retaining the published limit for each mutable v1 layer, combined resident work, and each physical GPU section. Pages and compression still obey both current whole-seed count limits.

A pilot would add a signed placement directory containing original source/version, reviewed exact pose, generation, and section hashes. It would use one seed construction reader to resolve the legacy overlay plus source pages, with exact sparse removal/replacement deltas under the same owner. The old reader, primary, previous-good, receipt IDs and exports remain valid for all legacy worlds. The pilot would begin with the geographically separated Manual 1/4 sites after independent terrain and service verification. Those sources already have exact native sidecar records and a much smaller local occupancy than their combined lifetime count. The roofs need a separate admissible renderer plan and should stay refused at their original counts and render budgets in the meantime.

The owner would stage immutable section blobs and independently validate their source identities, contents, neighbor halos, collision and section budgets before making a manifest reachable. The existing world placement lock would serialize a new authored-only manifest generation. Publication would use a single verified generation change after stage validation and retain the prior accepted generation. The existing settlement receipt owner must bind the new generation as part of its recoverable before/after witness. A receipt may reference only a generation observable and reversible through that witness. Interrupted or competing saves require verification of the exact known generation and cannot cancel foreign valid data. A pilot must fail before an affected edit or traversal when required neighbor pages are unavailable. These rules keep the existing save bundles and receipts independently verifiable without pretending LocalStorage and IndexedDB are one atomic transaction.

The first authorization can be limited to the exact two-site Manual 1/4 pilot and retain the existing numerical device envelope. It would allow coexistence of 2,135 authenticated authored rows under the new source-backed placement contract, with current 2,048 mutation/resident limits, current section ceilings, and no production approval until the full native, installed offline and physical iPhone checks pass. A larger Pack 3 exception can be considered on its own after exact renderer qualification. The storage audit leaves both current readers and their bounds in force.

## Reproduction

Run against the exact read-only Builder checkout and this repository. The recorded run took 2.93 seconds of wall time on Node 26.15.0 on the development host, with two original geometry reads, two recorded settlement inputs and no mesh regeneration. The measurement reports host audit elapsed time. [Exact machine report](original-construction-owner-storage-capacity.json) [Read-only audit](../../../../tools/civilization/audit-construction-owner-storage.mjs)

~~~powershell
node tools/civilization/audit-construction-owner-storage.mjs PINNED_BUILDER_CHECKOUT
~~~
