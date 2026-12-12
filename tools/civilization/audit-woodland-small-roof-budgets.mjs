import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { measureNorthRoofBudget } from './north-roof-budget.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, ...extra] = process.argv.slice(2);
assert.ok(builder && !extra.length, 'Pass the pinned Builder checkout.');
const { inherited, builderHead, builderTree } = await openPinnedBuilderSources(builder);
const entries = inherited.query({ category: 'house', biome: 'enchanted-forest', size: 'small' });
assert.equal(entries.length, 20);
const checked = [];
for (const { canonicalId, sourceVersion } of entries) {
  const blueprint = await inherited.inspectBlueprint(canonicalId, sourceVersion);
  assert.equal(createHash('sha256').update(JSON.stringify(blueprint)).digest('hex'), sourceVersion);
  const { viable, ...budget } = measureNorthRoofBudget(blueprint.placements);
  const footholds = new Map();
  if (budget.roofCells) for (const { x, y, z, peak } of viable) {
    const row = footholds.get(y) ?? { y, phases: 0, minimum: { x, z, peak } };
    row.phases++;
    if (peak < row.minimum.peak) row.minimum = { x, z, peak };
    footholds.set(y, row);
  }
  checked.push({ canonicalId, sourceVersion, dimensions: blueprint.footprint, ...budget,
    ...(budget.roofCells ? { footholds: [...footholds.values()] } : {}) });
}
console.log(JSON.stringify({ builderHead, builderTree, facing: 'north', checked, productionAdmitted: false }, null, 2));
