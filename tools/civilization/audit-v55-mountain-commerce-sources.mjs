import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { MANUAL14_MAX_CELLS } from '../../src/builder-assets/manual14-layer.mjs';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { measureNorthRoofBudget } from './north-roof-budget.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, archive, ...extra] = process.argv.slice(2);
assert.ok(builder && archive && !extra.length, 'Pass the pinned Builder checkout and complete verified geometry archive.');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const [pinned, manifestBytes] = await Promise.all([
  openPinnedBuilderSources(builder), readFile(resolve(archive, 'manifest.json')),
]);
const { builderHead, builderTree, inherited, readSourceBlob } = pinned;
const manifest = JSON.parse(manifestBytes);
assert.equal(manifest.builderHead, builderHead);
assert.equal(manifest.builderTree, builderTree);
assert.equal(manifest.records.length, 3030);
const index = readSourceBlob('docs/building-pool/unified/qualification/fixture-placement-candidates.json');
const fixtureIds = new Set(JSON.parse(index).rows.map(row => row.canonicalId));
const target = /^r2:(bakery|general-store|market-square):mountain:/;
const rows = manifest.records.filter(row => target.test(row.canonicalId));
assert.equal(rows.length, inherited.query({ biome: 'mountain' }).filter(row => target.test(row.canonicalId)).length);
const sources = [];

for (const { canonicalId, version, producerId, payloadSha256 } of rows) {
  assert.equal(inherited.get(canonicalId)?.sourceVersion, version);
  const bytes = await readFile(resolve(archive, version + '.json'));
  assert.equal(sha(bytes), payloadSha256 ?? version);
  const original = JSON.parse(bytes);
  assert.equal(original.id, producerId);
  const native = new Set((original.nativeMaterialOverrides ?? []).map(({ at }) => at.join(',')));
  const modes = new Map(), unresolved = new Map();
  const owners = { native: 0, pack1: 0, pack2: 0, pack3: 0, pack4: 0, pack5: 0 };
  const roof = [];
  for (const { x, y, z, material: asset, orientation = 0, physicalVariant: variant } of original.voxels) {
    const at = [x, y, z];
    if (native.has(at.join(','))) {
      owners.native++;
      continue;
    }
    const yaw = asset === 'pack2:013' ? 0 : orientation;
    const key = JSON.stringify([asset, yaw, variant ?? null]);
    if (!modes.has(key)) {
      try {
        const shape = resolveManualFivePackAsset(asset, { orientation: yaw, variant });
        modes.set(key, shape.sourcePack);
      } catch (error) {
        if (!['Pack 5 requires an explicit authored variant', 'Unknown manual Block Pack symbol'].includes(error.message)) throw error;
        modes.set(key, null);
        unresolved.set(key, { asset, orientation: yaw, variant: variant ?? null, reason: error.message, cells: 0 });
      }
    }
    const owner = modes.get(key);
    if (!owner) {
      unresolved.get(key).cells++;
      continue;
    }
    owners['pack' + owner]++;
    if (owner === 3) roof.push({ at, asset, orientation: ['north', 'east', 'south', 'west'][yaw] });
  }
  const manual14Cells = owners.pack1 + owners.pack4;
  const result = { canonicalId, sourceVersion: version, authoredDoors: original.openings.filter(opening => opening.type === 'entrance').length,
    extents: original.extents, testedFixtureAvailable: fixtureIds.has(canonicalId),
    declaredDependencies: (original.unresolvedDependencies ?? []).length, owners, manual14Cells, unresolved: [...unresolved.values()] };
  if (!unresolved.size && manual14Cells <= MANUAL14_MAX_CELLS) {
    const { viable, ...budget } = measureNorthRoofBudget(roof);
    result.northRoof = { ...budget, eligiblePhases: viable.length, heights: [...new Set(viable.map(({ y }) => y))] };
  }
  sources.push(result);
}
const categories = {};
for (const source of sources) {
  const category = source.canonicalId.split(':')[1];
  const result = categories[category] ??= { sources: 0, testedFixtures: 0, fullyResolved: 0, enteredRoofCheck: 0, passedRoofCheck: 0 };
  result.sources++;
  result.testedFixtures += Number(source.testedFixtureAvailable);
  result.fullyResolved += Number(!source.unresolved.length);
  result.enteredRoofCheck += Number(Boolean(source.northRoof));
  result.passedRoofCheck += Number(Boolean(source.northRoof?.eligiblePhases));
}
console.log(JSON.stringify({ builderHead, builderTree, manifestSha256: sha(manifestBytes), fixtureIndexSha256: sha(index),
  manual14CellLimit: MANUAL14_MAX_CELLS, categories, sources, productionAdmissions: 0 }, null, 2));
