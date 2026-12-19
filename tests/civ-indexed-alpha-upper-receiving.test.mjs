import assert from 'node:assert/strict';
import test from 'node:test';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { SettlementLayoutRefusal } from '../src/civilization/settlement-fit.mjs';
import { resolveManualFivePackAsset } from '../src/builder-assets/manual-five-pack.mjs';
import { meshManual14Chunk } from '../src/builder-assets/manual14-mesh.mjs';
import { composeIndexedTransparentStream, transparentStreamBytes } from '../src/indexed-transparent-stream.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { BLOCK, VoxelWorld, meshChunk } from '../src/voxel.mjs';
import { pack2WaterSectionVertices } from '../src/pack2-integration.mjs';
import { UPPER_SECTION_BYTES, admitUpperGpuBatch } from '../src/world-height-budget.mjs';

const key = 'sky:3,3,0';
// Native receiving regression with generated control geometry, not a real site or new building.
function fixture(stones) {
  const world = new Pack2LiveWorld(new VoxelWorld(180));
  const rows = new Map(), storage = {
    getItem: name => rows.get(name) ?? null,
    setItem: (name, value) => rows.set(name, value),
    removeItem: name => rows.delete(name),
  };
  const {numericId,orientation}=resolveManualFivePackAsset('pack4:030');
  const panes = Array.from({ length: 88 }, (_, i) => ({
    at: [48 + i % 16, 34, 48 + Math.floor(i/16)], asset: 'pack4:030', numericId, orientation,
  }));
  for (const {at} of panes) if (world.get(...at) !== BLOCK.AIR) assert.ok(world.set(...at, BLOCK.AIR));
  let left = stones;
  for (let y=20; y<32 && left; y++) for(let x=48; x<64 && left; x++) for(let z=48; z<64 && left; z++){
    if ((x+y+z)%2) continue;
    if (world.get(x,y,z) !== BLOCK.STONE) assert.ok(world.set(x,y,z,BLOCK.STONE));
    left--;
  }
  const construction = mountSettlementConstruction(world, storage, {allowCompactPack1: true});
  const result = construction.manual14.placeMany(panes);
  assert.ok(result.ok, result.reason);
  const fittings = meshManual14Chunk(construction.manual14.layer, 3, 3, 1);
  assert.equal(fittings.indexedTransparent?.indices.length, 15840);
  const vertices = meshChunk(world, 3, 3, 1);
  const water = composeIndexedTransparentStream(pack2WaterSectionVertices(world,3,3,1), fittings.indexedTransparent);
  return { construction, rows, vertices, water, bytes: vertices.byteLength+transparentStreamBytes(water) };
}

test('legacy Manual 1/4-only upper draft measures indexed alpha with its native opaque owner', t => {
  const light = fixture(100), dense = fixture(420);
  t.diagnostic(JSON.stringify({ light: light.bytes, dense: dense.bytes, denseOpaque: dense.vertices.byteLength, limit: UPPER_SECTION_BYTES }));
  assert.ok(light.bytes <= UPPER_SECTION_BYTES);
  assert.ok(dense.vertices.byteLength < UPPER_SECTION_BYTES && dense.bytes > UPPER_SECTION_BYTES);
  const entry = row => ({ key, section: 1, vertices: row.vertices, water: row.water });
  assert.equal(admitUpperGpuBatch(new Map(),[entry(light)]).staged,light.bytes);
  assert.throws(() => admitUpperGpuBatch(new Map(),[entry(dense)]),/Upper section exceeds inherited 864 KiB budget/);
  const untouched = [...dense.rows];
  assert.throws(() => dense.construction.validateUpperFurnishings(), error =>
    error instanceof SettlementLayoutRefusal && error.sectionKey === key &&
    error.message === 'Upper section exceeds inherited 864 KiB budget');
  assert.deepEqual([...dense.rows], untouched);
  assert.deepEqual(light.construction.validateUpperFurnishings(), [{ key, bytes: light.bytes }]);
});
