import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { meshPack3PhysicalAsset, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { CHUNK_SIZE } from '../../src/voxel.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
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
const roof = blueprint.placements.filter(cell => cell.asset.startsWith('pack3:')).map(cell => ({
  at: cell.at, vertices: meshPack3PhysicalAsset(cell.asset, cell.orientation === 'none' ? 'north' : cell.orientation).vertexCount,
}));

// The fixture contract admits the authored north-facing pose. Every horizontal
// alignment repeats after one chunk, so inspect each residue at plausible ground heights.
const minFoundationY = 4, maxFoundationY = 22;
const viable = [];
let smallestPeak = Infinity;
for (let y = minFoundationY; y <= maxFoundationY; y++) {
  for (let x = 0; x < CHUNK_SIZE; x++) for (let z = 0; z < CHUNK_SIZE; z++) {
    const buckets = new Map();
    for (const { at: [dx, dy, dz], vertices } of roof) {
      const chunkX = Math.floor((x + dx) / CHUNK_SIZE), chunkZ = Math.floor((z + dz) / CHUNK_SIZE);
      const key = [chunkX, runtimeSectionForY(y + dy), chunkZ].join(',');
      buckets.set(key, (buckets.get(key) ?? 0) + vertices);
    }
    const peak = Math.max(...buckets.values());
    smallestPeak = Math.min(smallestPeak, peak);
    if (peak <= PACK3_RUNTIME_CHUNK_VERTEX_LIMIT) viable.push({ x, y, z, peak });
  }
}
console.log(JSON.stringify({ builderHead, id, sourceVersion, title: blueprint.title, cornice,
  nativeBinding: { numericId: owner.numericId, variant: owner.variant, supportPolicy: owner.supportPolicy },
  roofCells: roof.length, vertexLimit: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT, smallestPeak, minFoundationY, maxFoundationY,
  poseCount: (maxFoundationY - minFoundationY + 1) * CHUNK_SIZE ** 2, viable, productionAdmitted: false }, null, 2));
