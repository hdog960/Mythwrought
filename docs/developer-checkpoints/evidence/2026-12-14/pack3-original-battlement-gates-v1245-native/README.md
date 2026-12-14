# Exact original Sunward battlement section packing

The existing literal Pack 3 material can represent the original Sunward Crenel Battlement `pack3:070` with its source triangle order, positions, lit RGB and UV endpoints. The fallback runs only after the previous ordinary and compact methods refuse. Its battlement inputs are per-piece and independent of neighboring shapes. The existing roof contact rule remains authoritative for the original mixed sections that still require concealed underlay removal.

The source-authenticated [phase screen](phase-screen.json) assembled Pack 3 section costs for nine original versions across 9,216 unique physical alignments. Three sources have additional section-compatible phases at the original limits. The phase counts are mathematical candidates before natural placement, authored backing and renderer verification. The nine screens include four unchanged raw-input refusals and two North Temperate watchtowers that already fit with the published path.

| Exact frozen source | Additional candidate phases | Authenticated Pack 3 cells in the executed native overlay | Newly demonstrated native sections |
| --- | --- | --- | --- |
| `r3:gatehouse:temperate:small:1` | 638 | 330 | 3 |
| `r3:gatehouse:desert:small:1` | 619 | 348 | 3 |
| `r3:watchtower:snow:small:2` | 4 | 400 | 1 |

The [paired native execution](exact-native.json) compares the same complete Pack 3 overlays against published v1245 and the candidate. The old runtime rejected all three atomically at the selected phases. The candidate mounted and cold-recovered all three sidecars in independent native air worlds. It independently decoded every new battlement input in seven affected sections, including all source position, per-face color, ordered UV and material fields. Those sections use 17,466–23,940 ordered inputs, 6,683–8,150 vertices and 275,520–340,200 bytes. The limits remain 24,000 inputs, 12,000 vertices, and 432,000 bytes. Same-section battlement removal and restoration recovered the exact mesh and save. Neighboring original roof removal and restoration also passed when that geometry was present. The native four-direction proof bounds the maximum cost of revealing all four existing roof contacts below the cost of one removed source tile.

The first exploratory comparator expected roof contact removal whenever present. The actual fallback retained complete source faces when they fit. The tested Temperate section therefore used 22,560 inputs and 321,240 bytes, while the comparison screen's optional contact bound was 22,308 and 320,736. The corrected comparator preserved both counts and verifies the actual ordered stream. No product cap or contact threshold was changed.

Run from the repository root with the pinned Builder checkout and a fresh output path:

```text
node tests/civ-original-battlement-gates-native.mjs <pinned-builder-root> docs/developer-checkpoints/evidence/2026-12-14/pack3-original-battlement-gates-v1245-native/phase-screen.json <new-report.json>
node --test tests/pack3-literal-roof.test.mjs tests/pack3-dense-builder-budget.test.mjs tests/pack3-runtime-stage.test.mjs tests/upper-compact-roof-staging.test.mjs
```

Native evidence covers only the approved support and material identity of the original Pack 3 geometry in the stated fixture. Natural structural placement, source-wide services, installed battlement optics and performance, deployment, and production admission remain outside this result.
