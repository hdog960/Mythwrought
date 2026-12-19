# Inspect exact prefab layers (developer only)

Run from the repository root:

```sh
node tools/civilization/inspect-prefab-layers.mjs source.json SOURCE_SHA256 fresh-report.json 3
node tools/civilization/inspect-prefab-layers.mjs source.json SOURCE_SHA256 fresh-reviewed-report.json 3 overlay.json OVERLAY_SHA256
```

The JSON report includes all authored layers and wall-fixture findings. The SVG
shows the selected authored Y layer (not a perspective view). Blue marks a fixture
with a present authored backing, green marks the backing, purple marks a fixture
that still needs checking, and red marks a missing or uncertain backing. Labels
are available on hover. With more than 4,096 cells or a span beyond 64×64, the SVG
refuses rather than shrinking the geometry into an unreadable image. The JS
function `inspectPrefabLayers` can still produce a JSON summary for large layers.

The source pin is SHA-256 over exact file bytes. The optional overlay pin is
SHA-256 over `JSON.stringify(overlay)`, accepting either that object or the same
object inside a JSON document's `overlay` field. The embedded exact original must
also hash to the source pin; supply an independently reviewed mount input. This
tool checks provenance bytes; it does not review or authorize them. Both output
files must be new. The tool does not modify either input.

A missing authored anchor is only a prompt for a native check (site terrain or
another owned construction layer may supply one). A backing shown in the authored
cells is not certified solid. This is not a render, placement, or catalog test.
Use it before terrain work only when exact authorized source material is in hand.

## Prestige batch advisory

Set `"prefabLayerSummary": true` in the batch JSON used by
`prestige-qualification-flow.mjs`. When this and `pack5SourcePrecheck` are
both enabled, they share the same exact source load and stock mounting adapter.
The report emits warning class totals and at most eight initial coordinates
(with at most four support anchors each). `raw-only` means there is no matching
stock mounting input; `not-verified` means the authored source was not verified.
No layer bodies or SVG are emitted automatically. This advisory does not refuse
or skip lots, authorize placement, or alter site or catalog decisions.
