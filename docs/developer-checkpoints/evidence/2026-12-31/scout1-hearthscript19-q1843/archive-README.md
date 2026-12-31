# Hearthscript Split Archive and Reading Rooms

Private Scout 1 D source proposal for q1707, 417903d07670096b96ecb0727c6e348db51ff248. Root review required. No live placement, role, authority, graphics or certification claim.

## Decisions for review

The frozen producer pins all three named fixtures to pack5:086 without a variant. The proposal keeps those exact hosts, purposes and function. It selects ledger-service for its worktop, lower shelf and accounts ledges. The page-shelves marker is an under-counter shelf. There is no added bookcase, inventory or gameplay. Both faces are reachable on all three. See face for stock dimensions and orientations. Each counter receives four feet, extending only to the existing floor.

The original 192 perimeter columns have source-shell tags. The proposal extends tops with 1,059 ordinary live:wood cells and closes 528 tier returns with the same wood. These 1,587 cells substantially change the upper elevations. No roof, open-footprint column, entrance, window, original voxel row, room or target is removed or shifted. A two-leg oak return backs the existing post at [29,12,21] where the high side meets lower roofs to the north and east. The other fittings retain original timber beams, lamps and window meshes. Neighbors, tints, parts and locations are in dCore.mjs. The predecessor reconstructs by removing the appended rows, overrides and localBearings. 75 concealed foundation bricks become live:stone under planks. These are equal solid volumes but the excavated finish differs. See bearing.json and budget.json for the exact section costs. The control does not establish a universal minimum at all alignments.

The discarded pack2:013 extension design failed at two control heights. The final control uses live:wood only on new upper cells, with the stock caps unchanged. The control origin [129,10,128] is prepared in a private FourRegionWorld with headroom listed in w19. Village is the lowest lawful control only. No natural lot, site reservation or settlement assignment is inferred.

## Verification

The stock pack2:020 centered and closed controls collide. Its open approach uses +0.10 X at the threshold returning to center inside. This is a tested geometric path, not an authored numeric offset. Both stock door halves, continuous full-body clearance, supporting floors, all four internal doors, five targets and the room components are checked. Each rendered and collision box must reach the base independently through a positive area. The exterior air test uses a conservative barrier subset and exact step interfaces, excluding the declared entry. Reopening that entry connects exterior air to the room volume.

The receiver uses the same fitted page accounting as the bakery proposals. The source-specific predicate only accepts this exact version, recipe and neighbor binding. Stock page equality fails without billing the 5,184 extra bytes per fixture. All three Pack5 pages match the CPU chooser and actual mesh bytes. No GPU upload was attempted. Cold restore in a separate process and rollback compare persisted bytes, the unfitted meshes and an unrelated key.

## Reproduce

Use a disposable copy of the pinned development source and assets with Node 24. Extract the ZIP into it. Source files already include runtime.patch. Merge specific data and predicate branches in Root's tree. Do not overwrite other private profiles. The frozen Builder helpers are included. The untouched public inputs for the patch are under pristine. This is a standalone one-source test.

    sha256sum -c SHA256SUMS
    python3 cpu.py && python3 pre.py
    node eligibility.mjs >matrix && cmp matrix classes
    node bind.mjs >v && cmp v verified
    node neg.mjs 19 >n && cmp n negative
    node skin.mjs 19 >g && cmp g shell
    RUN=fresh node s.mjs warm 19 >a && cmp a w19
    RUN=fresh node s.mjs cold 19 >b && cmp b c19
    node fixture.mjs >f && cmp f face
    node costcheck.mjs >cost && cmp cost budget.json
    node cost.mjs >orig && cmp orig unpatched.json

Use a new RUN prefix on subsequent trials.
