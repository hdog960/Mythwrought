import assert from 'node:assert/strict';
import test from 'node:test';
import { Manual14ChunkBudgetExceeded } from '../src/builder-assets/manual14-mesh.mjs';
import { validateHearthManual14Budget } from '../src/civilization/hearth-materializer.mjs';
import { tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { runtimeSectionForY } from '../src/world-height.mjs';
import { originalMaterialBudgetAlignment } from '../tools/civilization/audit-original-trade-section-phases.mjs';

test('terrain budget cache separates vertical Manual 1/4 contact phases within the same section', () => {
  const cells = Array.from({ length: 60 }, (_, column) =>
    [0, 1, 4, 5, 8, 9].map(y => ({
      asset: 'pack1:001', at: [2 * (column % 8), y, 2 * Math.floor(column / 8)],
    }))).flat();
  const heights = [...new Set(cells.map(({ at }) => at[1]))];
  const even = { origin: [-16, 8, 16], turns: 0 };
  const odd = { origin: [-16, 9, 16], turns: 0 };
  const equivalent = { origin: [32, 10, -16], turns: 0 };
  const sections = ({ origin: [, y] }) => heights.map(height => runtimeSectionForY(y + height));
  assert.deepEqual(sections(even), sections(odd));
  assert.deepEqual(sections(even), sections(equivalent));

  const extents = { x: 16, z: 16 };
  const measure = plan => validateHearthManual14Budget(cells, plan, tradePlacementTransform({ extents }, plan), true);
  const evenBudget = measure(even);
  assert.equal(evenBudget.busiestVertices, 10_800);
  assert.equal(measure(equivalent).busiestVertices, evenBudget.busiestVertices);
  assert.throws(() => measure(odd), error =>
    error instanceof Manual14ChunkBudgetExceeded && error.sectionKey === '-1,1,0');

  assert.notEqual(originalMaterialBudgetAlignment(even, heights, true), originalMaterialBudgetAlignment(odd, heights, true));
  assert.equal(originalMaterialBudgetAlignment(even, heights, true), originalMaterialBudgetAlignment(equivalent, heights, true));
  assert.equal(originalMaterialBudgetAlignment(even, heights, false), originalMaterialBudgetAlignment(odd, heights, false));
});
