import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { draftVillagePlacementStorage, readVillagePlacementSave, villagePlacementSaveKeys,
  writeReviewedVillageSave } from '../src/civilization/placement-save-repair.mjs';
import { prepareReviewedAuthoredPlacementDraft, openReviewedAuthoredPlacementProof } from '../src/civilization/reviewed-authored-placement-proof.mjs';
import { openReviewedAuthoredSource } from '../src/civilization/reviewed-authored-source.mjs';
import { openReviewedAuthoredTerrain } from '../src/civilization/reviewed-authored-terrain.mjs';
import { villagePlacementReceiptReference } from '../src/civilization/placement-stage.mjs';
import { openManual14CityTownReceipts } from '../tools/civilization/inspect-manual14-city-town-receipts.mjs';

test('expanded reviewed construction publishes one guarded physical image and retains both original receipt chains', async () => {
  const { sources, report: { seed, generator } } = await openManual14CityTownReceipts();
  const authoredTerrain = await openReviewedAuthoredTerrain({ seed, generator, sources });
  const isCurrent = () => true;
  const input = { sources, authoredTerrain, isCurrent };
  assert.equal(await prepareReviewedAuthoredPlacementDraft(input), null);
  const badSource = [{ ...sources[0], roadSha256: '0'.repeat(64) }, sources[1]];
  assert.equal(await prepareReviewedAuthoredPlacementDraft({ ...input, sources: badSource, expandedConstruction: true }), null);

  const prepared = await prepareReviewedAuthoredPlacementDraft({ ...input, expandedConstruction: true });
  assert.ok(prepared);
  const { before, construction } = prepared;
  const staged = construction.expandedSave;
  assert.equal(construction.world.manual14Layer.size(), 2135);
  assert.equal(construction.world.pack3Runtime.size(), 583);
  assert.equal(construction.world.pack5Layer.count(), 1048);
  assert.equal(construction.world.pack2Snapshot().cells.length, 3881);
  assert.deepEqual(construction.world.save().edits, []);
  assert.deepEqual(staged.pack3.map(bytes => bytes === null), [false, true]);
  assert.equal(staged.pack3[0], construction.world.pack3Runtime.serialize());
  assert.equal(construction.upperSections.length, 5);

  const storage = draftVillagePlacementStorage(seed, before);
  const stage = { seed, generator, before, staged };
  const options = { includeConstructionFence: true, includePack3: true };
  assert.equal(writeReviewedVillageSave(storage, stage), false);
  assert.deepEqual(readVillagePlacementSave(storage, seed, options), before);
  assert.ok(writeReviewedVillageSave(storage, stage, { hasWriteAuthority: isCurrent }));
  assert.deepEqual(readVillagePlacementSave(storage, seed, options), staged);
  const proofInput = { ...input, storage, prepared };
  const proof = await openReviewedAuthoredPlacementProof(proofInput);
  assert.ok(proof?.isCurrent());
  assert.deepEqual(proof.pairs.map(pair => [pair.placement.reference, pair.road.reference]),
    sources.map(source => {
      const scope = { seed, generator, site: source.site };
      return [villagePlacementReceiptReference(scope, source.placementSha256, 'placement'),
        villagePlacementReceiptReference(scope, source.roadSha256, 'road')];
    }));
  const { pack3: [roof] } = villagePlacementSaveKeys(seed, options);
  storage.removeItem(roof);
  assert.equal(proof.isCurrent(), false);
  assert.equal(await openReviewedAuthoredPlacementProof(proofInput), null);
  storage.setItem(roof, staged.pack3[0]);
  assert.equal(proof.isCurrent(), false);
});

test('both existing reviewed minus-88 editions still prepare their original legacy construction', async () => {
  const seed = -88;
  const generator = 'mythwrought-world-ascension-v45';
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async url => new Response(await readFile(url));
  try {
    for (const [edition, pack2Rows] of [[1, 5123], [2, 6258]]) {
      const input = await openReviewedAuthoredSource(seed, generator, edition);
      const draft = await prepareReviewedAuthoredPlacementDraft({ ...input, isCurrent: () => true });
      assert.ok(draft);
      assert.equal(Object.hasOwn(draft.construction, 'expandedSave'), false);
      assert.equal(draft.before.constructionFence, undefined);
      assert.deepEqual(draft.construction.world.save(), { schema: 1, seed, edits: [] });
      assert.equal(draft.construction.world.pack2Snapshot().cells.length, pack2Rows);
      assert.equal(draft.construction.manual14.format, 'mythwrought.manual-block-packs-1-and-4.v1');
      assert.equal(draft.construction.pack5.format, 'mythwrought.pack5.builder-layer.v1');
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
});
