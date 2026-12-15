# Native Pack 3 triangle-fan experiment

The existing literal Pack 3 vertex data can represent each original quad as four ordered indices followed by a fixed-index restart. The five submitted indices expand to the original two ordered triangles and preserve the final vertex of each triangle for flat material. The proof compares complete Float32 positions, lit colors, UV endpoints, and material values. Every restart contributes two bytes and one index to the unchanged limits. [WebGL 2 fixed-index restart](https://registry.khronos.org/webgl/specs/latest/2.0/#PRIMITIVE_RESTART_FIXED_INDEX) · [OpenGL ES 3.0.6 triangle fan assembly](https://registry.khronos.org/OpenGL/specs/es/3.0/es_spec_3.0.withchanges.pdf#page=35) · [OpenGL ES 3.0.6 flatshading table](https://registry.khronos.org/OpenGL/specs/es/3.0/es_spec_3.0.withchanges.pdf#page=105)

The [raw native proof](native.json) uses the five original versions and poses from the existing [section screen](../forest-market-large-01-pack3-1290-native/neighbor.json.gz). Each original first refused through the published intrinsic owner. The experiment verified source-equivalent bytes in every physical roof section. The remaining controls include the earlier [Medium Desert Jeweler section refusal](../pack3-original-medium-desert-jeweler-section-bound/) and Temperate Small House 007 below.

| Original | Physical roof sections | Maximum fan indices | Maximum vertices | Maximum vertex and index bytes | Roof representation |
| --- | ---: | ---: | ---: | ---: | --- |
| Enchanted Forest Small House 006 | 8 | 20,130 | 9,504 | 382,404 | Within bounds |
| Snow Small House 006 | 10 | 20,540 | 9,776 | 393,016 | Within bounds |
| Temperate Small House 006 | 8 | 21,260 | 10,036 | 403,816 | Within bounds |
| Temperate Small House 005 | 8 | 22,685 | 10,699 | 430,534 | Within bounds |
| Temperate Small House 007 | 12 | 24,590 | 11,614 | 467,284 | Refused |

The accepted roof-only representation limits are 24,000 indices, 12,000 vertices, and 432,000 bytes per physical section. The native proof took 1.320 seconds. Reproduce it at the associated experimental evidence commit with the approved pinned Builder checkout and a fresh report path.

~~~text
node tests/civ-pack3-literal-fan-native.mjs <pinned-builder> docs/developer-checkpoints/evidence/2026-12-14/forest-market-large-01-pack3-1290-native/neighbor.json.gz <new-report.json>
~~~

The specification establishes the API contract. GPU pixel parity, driver expansion or submission overhead, exact staged terrain and water, normal saved edits, disconnected stock recovery, and physical iPhone performance require separate execution. This proof grants no building admission.

## Stock candidate and installed preflight

Candidate `cf774fe51f1e9507cea10f51300e2861c287acb4` preserves the existing triangle prefix, adds a fan suffix only when previous roof-only representations refuse, and counts both spans in the same stock index buffer. The first [candidate runtime report](runtime-native.json) passed the four complete original Pack 3 overlays and kept the counterexample refused before mutation. Each affected section recovered the exact mesh and collision after an ordinary remove and replace, plus a fresh owner restore. The first focused run found an older case whose intended over-budget fixture now fits. The updated test keeps that exact case as a fan acceptance witness and verifies atomic refusal with a larger fixture above the same limits. All 67 focused regressions then passed.

The [grounded Forest witness](forest-stock-fixture.json) prepares 72 exact original cells inside natural seed 180 owner `[2,1,6]`. The audited total is 1,399,068 CPU staging bytes and 648,384 upload bytes. The exact staging limit succeeds and the same geometry with four additional backing bytes refuses. The 10,230 triangle indices precede 20,130 fan indices including every restart. Owner restore emits the same VBO and EBO, and the original world save remains byte exact. The stock browser fixture independently uses the normal placement bridge, preserved historical save and grounded point `[45,113,26]`.

Set `CIV_UPPER_ROOF_WITNESS=fan-forest-small` in `tests/civ-upper-compact-roof-composition-browser.mjs` with the exact immutable runtime release and asset manifest. The runner requires the stock triangle prefix followed by the fan draw on the authenticated shared buffers. It then checks disconnected reload, unchanged physical shape rows, original-source attribute equality, and the same above, detail and below art thresholds using the installed shader. The browser run and physical iPhone device performance are pending.
