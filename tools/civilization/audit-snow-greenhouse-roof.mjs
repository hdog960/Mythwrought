import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { measureNorthRoofBudget } from './north-roof-budget.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, ...extra] = process.argv.slice(2);
assert.ok(builder && extra.length === 0, 'Pass the pinned Builder checkout.');
const { inherited, builderHead } = await openPinnedBuilderSources(builder);
const id = 'r1:greenhouse:snow:medium:001', { sourceVersion } = inherited.get(id);
const blueprint = await inherited.inspectBlueprint(id, sourceVersion);
assert.equal(createHash('sha256').update(JSON.stringify(blueprint)).digest('hex'), sourceVersion);
assert.equal(await inherited.loadBlueprint(id, { settlement: 'city', version: sourceVersion }), null);
const { createHearthFixtureContract } = await import(pathToFileURL(resolve(builder, 'tools/building-pool/fixture-placement-contracts.mjs')));
const contract = createHearthFixtureContract(blueprint, { sourceVersion, turns: 0,
  maxFoundationCells: blueprint.placements.filter(cell => cell.role === 'foundation').length * 4 });
assert.deepEqual(contract.orientations, [0]);
const cornices = blueprint.placements.filter(cell => cell.asset === 'pack1:005');
assert.equal(cornices.length, 1);
const [cornice] = cornices;
const owner = resolveManualFivePackAsset(cornice.asset, cornice);
console.log(JSON.stringify({ builderHead, id, sourceVersion, title: blueprint.title, cornice,
  nativeBinding: { numericId: owner.numericId, variant: owner.variant, supportPolicy: owner.supportPolicy },
  ...measureNorthRoofBudget(blueprint.placements), productionAdmitted: false }, null, 2));
