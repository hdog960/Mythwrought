import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createManual14Layer, createManual14SectionView, MANUAL14_FORMAT, MANUAL14_MAX_CELLS }
  from '../src/builder-assets/manual14-layer.mjs';
import { manual14ChunkKey, meshManual14Chunk } from '../src/builder-assets/manual14-mesh.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { BLOCK, VoxelWorld } from '../src/voxel.mjs';

const source = new URL('./fixtures/manual14-carpenter-pilot-source.json', import.meta.url);
const compact = { allowCompactPack1: true };
const brick = at => ({ at, asset: 'pack1:002', numericId: 10, orientation: 0, variant: 'lower' });
const crate = at => ({ at, asset: 'pack4:057', numericId: 170, orientation: 0 });
const index = rows => new Map(rows.map(row => [row.at.join(','), row]));
function pagePorts(pages) {
  const indexes = new Map([...pages].map(([key, rows]) => [key, index(rows)]));
  return {
    directory: new Map([...pages].map(([key, rows]) => [key, { count: rows.length }])), generation: 1,
    readRows: key => pages.get(key), readRow: at => indexes.get(manual14ChunkKey(at))?.get(at.join(',')) ?? null,
  };
}

test('the original Carpenter shapes stay exact across more than a legacy seed of construction', () => {
  const raw = readFileSync(source);
  assert.equal(createHash('sha256').update(raw).digest('hex'), 'e750c56b0e9c5c52f2e88904f62af884d0140470eff410dbd714e5492eade639');
  const fixture = JSON.parse(raw);
  const world = new Pack2LiveWorld(new VoxelWorld(179));
  const originalCrate = [-5, 22, -20], bearing = [-5, 21, -20];
  assert.ok(world.placePack2(...bearing, 59, { rotation: 0 }));
  const pages = new Map(fixture.pages.map(({ key, runs, crate: present }) => {
    const rows = runs.flatMap(([x, z, length]) => Array.from({ length }, (_, i) => brick([x, 20, z + i])));
    if (present) rows.push(crate(originalCrate));
    return [key, rows];
  }));
  const view = createManual14SectionView(world, pagePorts(pages), compact);
  assert.equal(view.size(), 2055);
  assert.equal(view.upperOccupied('sky:-1,-2,0'), true);
  assert.equal(view.get(originalCrate).asset, 'pack4:057');
  assert.ok(view.supportsLegacyCell(bearing));
  const firstBrick = pages.values().next().value[0];
  const [x,y,z] = firstBrick.at;
  const [lowX,lowY,lowZ,highX,highY,highZ] = view.get(firstBrick.at).shape.collisionBoxes[0];
  assert.ok(view.collision([x+lowX+.05,y+lowY+.05,z+lowZ+.05,x+highX-.05,y+highY-.05,z+highZ-.05]));
  assert.equal(view.get([800,20,800]), null);
  const all = [...view.entries()].map(({at,numericId,orientation,variant})=>[at,numericId,orientation,variant])
    .sort(([a],[b])=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]);
  assert.equal(createHash('sha256').update(JSON.stringify(all)).digest('hex'), fixture.authoredRowsSha256);
  for (const [key, entries] of pages) {
    const coords = key.split(',').map(Number);
    const legacy = createManual14Layer(world, compact);
    legacy.restore({ format: MANUAL14_FORMAT, seed: world.seed, entries });
    assert.deepEqual(meshManual14Chunk(view, ...coords), meshManual14Chunk(legacy, ...coords));
  }
  assert.ok(view.residency().cachedRows < MANUAL14_MAX_CELLS/2);
  assert.ok(view.residency().peakDecodedRows <= MANUAL14_MAX_CELLS);
});

test('dormant neighboring sections retain original support and unread pages fail closed', () => {
  const lower = [2,19,2], upper = [2,20,2];
  const world = { seed: 21, get: () => BLOCK.AIR };
  const pages = new Map([[manual14ChunkKey(lower),[brick(lower)]],[manual14ChunkKey(upper),[crate(upper)]]]);
  const ports = pagePorts(pages);
  const view = createManual14SectionView(world, ports, compact);
  assert.equal(view.get(upper).asset, 'pack4:057');
  assert.ok(view.supportsLegacyCell(lower));
  assert.throws(() => createManual14SectionView(world, {
    ...ports, readRows: name => name===manual14ChunkKey(lower) ? null : ports.readRows(name),
  }), /Missing or incomplete/);
  assert.throws(() => createManual14SectionView(world, { ...ports, readRow: () => null }), /index disagree/);
  pages.delete(manual14ChunkKey(lower));
  assert.throws(() => createManual14SectionView(world, pagePorts(pages)), /Missing certified structural mount/);
});
