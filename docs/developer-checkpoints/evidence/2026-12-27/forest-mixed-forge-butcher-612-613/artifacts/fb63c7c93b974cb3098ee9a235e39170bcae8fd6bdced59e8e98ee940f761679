// Read a single original bakery placement, never a list of proposed fixture replacements.
import assert from 'node:assert/strict';
import { decodeManual14ExpandedDocument, readManual14ConstructionFence } from '../../src/builder-assets/manual14-expanded-documents.mjs';
import { villageBakeryForPlot } from '../../src/civilization/original-village-bakeries.mjs';

export function readBakeryManual14(plot, staged, scope) {
  const row = villageBakeryForPlot(plot);
  assert.ok(row && row.occupation === 'baker', 'Unregistered bakery construction');
  assert.equal(Object.hasOwn(staged, 'constructionFence'), Boolean(row.manual14Rows));
  const [primary, previous] = staged.manual14;
  if (!row.manual14Rows) {
    const saved = JSON.parse(primary);
    assert.equal(saved.seed, scope.seed);
    return saved.entries;
  }

  // A pristine native lot is expanded once. No imported module recipe,
  // previous tenant, removed cell or fallback image may stand in for the building.
  const fence = readManual14ConstructionFence(staged.constructionFence[0], scope);
  assert.equal(fence?.legacyAuthoredTerrain, null);
  const backup = decodeManual14ExpandedDocument(previous, scope);
  assert.deepEqual([backup.revision, backup.sources.length, backup.pages.length], [0, 0, 0]);
  const saved = decodeManual14ExpandedDocument(primary, scope);
  assert.deepEqual([saved.revision, saved.sources.length], [1, 0]);
  const entries = saved.pages.flatMap(page => page.changes.map(edit => edit.row));
  assert.equal(entries.length, row.manual14Rows);
  assert.ok(entries.every(Boolean), 'Missing authored bakery cell');
  return entries;
}
