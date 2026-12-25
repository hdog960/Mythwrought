MOUNTAIN SMALL GATEHOUSE 2: guard, gate, Save and cold reopen pass at two ordinary Villages
r3:gatehouse:mountain:small:2 @ 50e873146f84db6bcc8048bb98197f29f7d600ab895429797f3789e4d4dcb5f1
Helper 1 C, 25 Dec 2026. Base: 533f19b9606b003f05c40b1e20f058bb3772f6f3. For Dot's review. Nothing pushed, published or cataloged.

FILES
mountain-gatehouse-2-patch.txt      17,952 bytes   SHA-256 572abf77e5cc062af09b6082a711b8f3574f19c21f5f37bb318556caf5d728d8
mountain-gatehouse-2-evidence.zip  640,712 bytes   SHA-256 27c624c3b175cdc8bbdba4c830b338d549b17731ade0fb97ec612e2527e98a4f

WHY THE TWO VILLAGES WERE REFUSED
167826651 [9,8]   First refused cell [7354,10,6498] is LEAVES (7). It is live, natural and unedited, and belongs to the named
                  landmark fallenGiant. Line 123 was right to refuse it. It is not a mixed ordinary block and not an unknown tree;
                  the message only says the block is outside the Mountain tree list.
                  Caller: survey hill step -> prepareOrdinaryInstitutionHill -> planInstitutionMountainTrees
                  -> planGeneratedTreeClearance (biome mountain).
1417612859 [0,6]  I could not reproduce the tree message here on 533f19b9. The refusal is protected-fill at [461,8,4910], an empty
                  cell beside the court landmark. A second place there stops at [522,9,4873], one WOOD (4) block with no tree owner
                  that belongs to the old landmark layer. That refusal is also right.

CAUSE
The gatehouse survey tried only its first one or two centres. This building is 45 x 65 with a road gate at each end, so a centre
beside the Village middle usually lies across a landmark. Tree clearance is not at fault and is unchanged.

FIX (tools and one test only; no src change, so no reseal)
- tools/civilization/clear-hill-centers.mjs (new). After the stock centres, it suggests ground that touches no landmark and where
  both gates meet natural ground. It only suggests: every stock tree, cut, fill, water, owner, door and road check still decides.
- Village gatehouse survey: uses those centres, and keeps up to three raised places because the street joining both gates is only
  checked after a real mount. Other building types keep their centres. Hill refusals now also print the owner, e.g. "fallenGiant".
- One-site gatehouse checker: accepts this exact source.

RESULT
Village             Origin             Installed job            Time       Pair SHA-256   Report SHA-256
1518278573 [-1,0]   [-282, 17, 360]    pass, no page errors     202.9 s    2e5a0733...    f4cb4518...
1417612859 [-2,0]   [-1306, 8, 546]    pass, no page errors     158.7 s    2e93a77c...    e631db75...
Each job: all 24 gate panels closed with the normal Place button, guard walked room to gateway, normal Settings Save, server
stopped, cold offline reopen with identical saved bytes, same guard restored, gate reopened. Full hashes: checker-result.json.
The two refused Villages still give no pair. In the 112-block search window, [9,8] has no place that clears every landmark and
meets the ground at both gates. [0,6] has one, but no two-way street could be joined to its gate.

CHECKS RUN
- New test 3/3; existing gatehouse tests 30/30, on a clean checkout of today's tip 89e667a0 with the patch applied.
- Patch applies to 533f19b9 and 89e667a0. The stage seal check still passes unchanged.
- With the patch and no place given by hand, the survey found native placements at both passing Villages.
- The repository's one-site checker passes both jobs and refuses each report when its cold gate state is altered.

FOR DOT TO KNOW
- I passed a place by hand (--terrain-center) for the two pairs used in the jobs. Unaided, the survey picks the same place at
  1518278573 [-1,0] with the same paved hash, and a place two blocks north at 1417612859 [-2,0].
- Jobs ran in a private candidate-only build (455 -> 456, seal d6a51b85...) on Linux Chrome with software graphics at 640 x 360.
  Not run on the MSI PC. Harpies hit the standing test player; the runner's stock defence fought them off.
- The runner is your Temperate gatehouse runner with the panel count, browser path, graphics flags and outside camera changed.
- I issued no job-ready receipt. The second Village can count toward the two catalog sites if you accept it.
- The three Codex queue files are still unreachable from here, so I could not check for overlap with another lane.
