# Original mill function and the next compatible construction source

The frozen Desert medium mill `r3:mill:desert:medium:1`, version `c877c428155e0878f4d8e88c0e8d60a89a349012ea01735225197ba7b0464cd5`, mounts 2,267 Manual 1/4 rows in its scoped native composition. The archived build accepted and cold-rebuilt all touched sections under the current owner budgets. The 214 ms source-only audit authenticated the original producer and reused that scoped result. It found the actual dried-grain crates at `[6,2,5]`, fixed shaft casing at `[30,3,16]`, sunshade column at `[3,6,3]` and structural grind pier at `[8,2,17]`. The original rotor marker at `[33,10,17]` has no asset reference or physical cell. Its exact producer records the missing wind vane, powered rotor and grain processing. The case needs authored machinery geometry and a compatible processing contract with real game inputs, outputs and persistence before it can support a functional station. [Source function audit](original-desert-medium-mill-function-source.json) · [Existing scoped composition and cold proof](original-desert-medium-mill-expanded-composed-native.json)

Two close alternatives retain independent dependencies. The authenticated Desert small blacksmith `:5` names its Pack 4 firebox and Pack 5 hammer station as inactive and calls the firebox cold. Its geometry receives no active forge authority. Desert small lumberyard `:3` received all 3,252 static source cells, including 2,354 Manual 1/4 and 95 Pack 3 rows. Its stated west and east stock positions are circulation cells, with the closest authored timber and crate three and one cells away respectively. All eight chosen north phases at Y17 and Y21 passed Pack 3 and refused Manual 1/4. Its producer also records missing working machinery. These checks distinguish the exact receiving gaps from the earlier mill terrain survey.

The next exact source in the same saved-construction cohort with both intrinsic section gates green is Temperate small gatehouse `:1`, version `012edd5fbbda042dd59aa2451dccf2f231c4b4327cdebbc3b0880caaace6b4f1`. All 5,508 original cells reach the stock receiver, including 3,839 Manual 1/4 and 330 Pack 3 rows. The original supply cache has a physical `pack4:057` cell at `[31,2,14]`. Of 16 sampled phases, the exact north phase `[12,17,12]` passes both intrinsic section owners. The reproducible one-phase control took 164 ms. The existing partial aperture evidence and earlier Pack 3-only evidence retain their original scope. The prepared full fixture extends them to all owners, cold recovery and all authored access edges at the same exact phase. The separate movable-gate marker at `[19,2,32]` retains its missing actuator and guard staffing. [Gatehouse source and exact phase](original-temperate-small-gatehouse-expanded-preflight.json) · [Earlier aperture proof](../2026-12-04/temperate-gatehouse-native.json) · [Earlier Pack 3 proof](pack3-original-battlement-gates-v1245-native/README.md)

~~~powershell
node tools/civilization/audit-original-mill-ground-bearing.mjs PINNED_BUILDER FRESH_MILL_FUNCTION.json --function-only
node tools/civilization/audit-temperate-gatehouse.mjs PINNED_BUILDER --prepare-expanded FRESH_GATEHOUSE_PREFLIGHT.json
node tools/civilization/audit-temperate-gatehouse.mjs PINNED_BUILDER --expanded FRESH_GATEHOUSE_NATIVE.json
~~~

## First whole Gatehouse replay

The whole native replay used `e71b9556` and runner `b17f2fda` at the previously qualified intrinsic phase. It reached the cold-mounted construction and received the real composed staging refusal at `sky:2,1,0`. The complete static collision route and final save equality occur after the refused stage. The first run had 2,335 MiB free and zero managed Chromium processes. [First whole-body refusal](original-temperate-small-gatehouse-first-composed-refusal.json) · [Exact process log](original-temperate-small-gatehouse-first-composed-refusal.log.gz)

A one-section diagnostic at the same pose called the existing compositor and traced its own exact budget requests in an isolated module copy. Scalar, Manual 1/4 and Pack 3 retained 269,568, 427,680 and 573,480 bytes respectively. The intact ordered index stream needs 35,298 UInt16 elements and 27,492 nine-float vertices. The 1,060,308-byte packet independently exceeds the 884,736-byte upload cap by 175,572 bytes. Retained inputs and the exact output require 2,331,036 staging bytes, 233,884 above the 2 MiB limit. The first one-section probe took 391 ms. [Measured staging and upload](original-temperate-small-gatehouse-composed-staging.json)

With this section's exact element count and current byte layout, the final upload can hold at most 22,615 vertices. A stage that keeps all current sources can hold at most 20,995. Even eliminating the entire element array mathematically leaves 989,712 vertex bytes. The 462 ms follow-up found 25,828 globally unique rows using exact bit equality across all nine existing fields. Keeping the full 35,298 indices would still require 1,000,404 upload bytes and 2,271,132 staged bytes, respectively 115,668 and 173,980 over their limits. An exact hypothetical 32-byte vertex would need 897,092 upload bytes at the same ideal sharing count, 12,356 over the cap. The complete current pose therefore needs a different exact physical representation or an independently qualified physical alignment. Current receiving fixes this design's north orientation and relative source cells. Other terrain and physical phases, the movable gate, installed behavior and admission remain open.

~~~powershell
node tools/civilization/audit-temperate-gatehouse.mjs PINNED_BUILDER --measure-refusal FRESH_STAGING_REPORT.json
~~~


## Exact per-section vertex palette

The same rejected section has 49 distinct RGB bit patterns and three distinct material-field values. A 24-byte row retains the exact Float32 bits of XYZ and UV and stores a UInt16 index for each palette. The in-process proof reconstructs all nine original fields for all 27,492 stock vertices and each of the 35,298 ordered source triangle rows. It keeps the original index bytes and their SHA-256 `755c639ea00d35e873cceeb1369bdc9923416f3df4905bb2d1cbd1f8eaf40843`. The proof took 501 ms with 2,920 MiB free. [Exact palette measurement](original-temperate-small-gatehouse-exact-vertex-palette.json)

| Exact representation cost | Bytes |
| --- | ---: |
| 24-byte vertex rows | 659,808 |
| RGB palette | 588 |
| Material palette | 12 |
| Original UInt16 elements | 70,596 |
| Projected draw buffers and dictionaries | 731,004 |
| Projected staging with the original retained inputs | 2,001,732 |

The projected draw cost leaves 153,732 bytes under the inherited section cap. Retained inputs and the packed outputs leave 95,420 bytes under the inherited staging cap. An RGBA-aligned RGB palette adds 196 bytes. The accounting assumes the renderer writes the compact output directly. The probe's ordinary Float32 reference buffer serves the bitwise comparison. Production encoding and shader integration, GPU behavior, fallback, and installed-device qualification remain separate.


## Bounded direct packing

The isolated native encoder writes the existing triangle-pair index order into its final UInt16 buffer and writes each XYZ, UV and palette-ID row directly into its final 24-byte buffer. It uses bounded RGBA-aligned RGB and material dictionaries with 5,120 bytes of total backing storage and no intermediate nine-float vertex allocation. Its reader checks section dimensions, element indices and palette IDs before exposing bit-exact rows. Focused tests exercise distinct Float32 bit patterns including signed zero and NaN payloads, both dictionary overflows, malformed inputs and a one-byte excess over either budget.

The exact Gatehouse section reproduced the prior stock index digest and reconstructed all 35,298 ordered rows. The direct codec and reconstruction took 57 ms within a 558 ms native probe. The final 659,808 vertex bytes, 70,596 element bytes, 784 aligned RGB dictionary bytes and 12 material dictionary bytes total 731,200 uploaded bytes. The 1,270,728 live input bytes, final vertex and element arrays and full 5,120 bytes of palette storage total 2,006,252 staged bytes. The measured headroom is 153,536 per section and 90,900 in staging. [Direct codec result](original-temperate-small-gatehouse-direct-palette.json)

~~~powershell
node --test tests/terrain-section-palette.test.mjs
node tools/civilization/audit-temperate-gatehouse.mjs PINNED_BUILDER --direct-palette FRESH_DIRECT_REPORT.json
~~~

This prototype is an isolated native representation. Stock rendering still uses its existing compositor. Integration, WebGL verification, combined resident workloads and installed optics remain separate.
