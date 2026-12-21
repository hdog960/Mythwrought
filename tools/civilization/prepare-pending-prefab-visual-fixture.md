
### Pending original, prefab-only visual fixture

```sh
node tools/civilization/prepare-pending-prefab-visual-fixture.mjs BUILDER ID SOURCE_SHA256 INTRINSIC_REPORT NEW_FIXTURE.json
```

This detached developer tool requires the exact frozen unadmitted Alpha
original plus a separately retained official intrinsic report. It retains the
official materialization and cold owner snapshot on its **controlled synthetic
bearing substrate**, not a settlement site. The fixture has no site, route,
lease, Save, qualification or production authority. The stock placement-stage
reader deliberately rejects it. On the receiving side supply an independently
pinned fixture SHA and the same authentic intrinsic result; the verifier
reopens and compares every owner, including the native collision asset
snapshot. Do not substitute the positive owner verification for
`originalVisual`: that still needs an actual recognizable exact-source,
stock-rendered frame from an isolated developer-only receiver.

For a visual fixture with Pack 5 cells, the command opens the pinned Builder,
checks the independent intrinsic contract and recomputes the ordered variant
assignments after resolving authored doors. The reader checks the restored
world anchors, rotations, variants and door panels. It refuses moved fixtures
and other geometry edits. No changes to the CLI or signed input format are
needed. To read the file in a separate process use the same module as follows.

```js
const source = await openPrefabVisualSource(builder, intrinsic);
const result = openPendingPrefabVisualFixture(bytes, {expectedSha256, intrinsic, source});
```

Open the source locally from the exact Builder checkout. A serialized copy
of the returned object cannot stand in for that check. Existing zero-override
fixtures without Pack 5 cells can still omit `source`. Pending source resolution
gives a candidate for material review only. All native, site, rendered visual
and publication checks remain separate.
