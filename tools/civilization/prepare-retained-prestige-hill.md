# Developer retained-road hill host

This optional Node developer host does not install a save, issue any receipt, or
admit an original. No normal game entrypoint invokes it. It requires the
separate sealed hill-footing receiver.

Call `prepareRetainedPrestigeHillDraft` from a trusted local developer module
using the same authenticated candidate-only catalog and the scoped original
mounting adapter used by this prefab's native qualification. Never load a game
or user storage object as a host input. It accepts the exact native archived
placement and paving bytes, owner-reviewed original brush plan, spec and
reservation bytes, and separately supplied review bytes and expected review
digest. The whole review is explicit, including the old stages, exact original
and contract, scope/class/biome, fixed pose, anchor/route, all original owner
banks and independently reviewed raised owner snapshot. The spec and
reservation use the existing composed-brush formats.

`mythwrought.dev-retained-hill-input.v1` review fields:
`scope, original, pose, classification, biome, anchor, routeBounds,
routeSha256, beforeSha256, raisedBeforeSha256, contractSha256, placementSha256,
pavingSha256, brushSha256, specSha256, reservationSha256`. Bounds are inclusive
`[minX,minZ,maxX,maxZ]`. Review hashes are not inferred from ordinary save data.
Use the stock exact candidate contract and Builder planner; do not create an
admission to make the tool run.

The host rederives all brush rows and a zero-paving exterior connection to the
exact existing road. The dock is bound to the authored door, pose and facing.
This is not an invented pre-mount interior walk: stock Prestige still verifies
the mounted doorway against actual collision. Older native stage snapshots
lacking a literal Pack3 member may normalize only to a completely empty stock
Pack3 bank. All other owner contents must match. The raised world uses only
private scratch storage and must match the independent full-bank pin before the
sealed stock receiver runs. A malformed, changed, or unproved input refuses.

`detached-unapplied-retained-road-stage` binds the raw new placement stage to
the old paving evidence and separately raised before image. It must not be
relabeled as a consecutive paving receipt, spliced into the old receipt, or
installed into a live save by this tool. Any supported installed test, normal
Settings Save, independent offline reopen and catalog qualification remain
separate. No caller should treat the outcome as a role or approval grant.

## Joint hill + new connector (opt-in developer use)

Call the same `prepareRetainedPrestigeHillDraft` with review kind
`mythwrought.dev-retained-hill-joint-input.v1`. Pass the exact predecessor
placement and paving bytes, stock-authenticated catalog and authored overlay
adapter, brush plan, raw spec and raw reservation manifest. The DEV reviewer
must independently pin the expected review file; a digest calculated by an
untrusted caller from its own packet is not independent review. The old
zero-paving kind and ordinary gameplay paths are unchanged.

The joint review carries:

- Exact `scope`, `original`, `pose`, `classification`, `biome`, retained-road
  `anchor`, and real 3–5 point stock `approach` from the authored doorway to
  the dock.
- `placementSha256`, `pavingSha256`, `brushSha256`, `specSha256`,
  `reservationSha256`, `contractSha256`, `beforeSha256`,
  `raisedBeforeSha256`, and `roadSha256` of the exact stock route/cell plan.
- Expected `planSha256`, `buildingSha256`, `jointPavingSha256`, and
  `extensionSha256`, with the exact `hill-road-<slug>` extension key. Use a
  detached native survey/stock draft to obtain the expected outputs; never
  treat a successful draft as review. The spec's optional `retainedLanding`
  is one directly adjacent natural read-only step, not an editable road cell.

```js
const draft = await prepareRetainedPrestigeHillDraft({
  reviewBytes, expectedReviewSha256, placement, paving, brushPlan,
  specBytes, reservationBytes, catalog, buildHearthsDoorSuccessor,
});
if (!draft.ok) throw new Error(draft.state);
// Send the exact planned stage bytes for independent owner review.
// None of the returned values grants an install, journal, role, or admission.
const { placement: building, paving: connector, extension } = draft;
```

The helper reopens all owner banks, recomputes the protected additive brush,
pins the existing road, exercises the actual native materializer and checks the
original pavers, all prior Pack 2 members, and the mounted connector in both
directions. The joint private bearing port only applies to exact brush-owned
new paver columns and cannot exempt player edits, foreign cells, existing
paving, a changed landing, or other protected terrain. A re-pinned foreign
building stage is not accepted as an input: all building and paving bytes are
actually rederived by stock code and compared to the reviewed hashes.

A separate runtime owner may apply an independently authorized output only
through the existing stock reviewed-extension transaction with genuine
published-in-that-save rev1/2 receipts and exact current banks. That
transaction remains the sole issuer and recovery implementation; this tool
does not call it or create a review record, browser grant, selection, or
catalog admission. It does not lift the current class/plot limit.

Before staging the development app, regenerate the release/offline seal for
all changed runtime modules and their dependencies according to the existing
stage release process. Do not list private fixture files or publish a local
owner review packet.
