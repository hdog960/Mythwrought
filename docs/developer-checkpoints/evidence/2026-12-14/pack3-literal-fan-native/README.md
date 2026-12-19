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
