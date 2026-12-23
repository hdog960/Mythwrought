import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, worldKey } from '../src/voxel.mjs';
import { prepareHillsideReceiver } from '../src/civilization/settlement-hillside.mjs';
import { doorCorridor, isSharedYardEdge, isSoftYardBorderProof, maxSharedYardDepth, openSharedYardEdge, proveSoftYardBorder,
  softMarginGeometry } from '../src/civilization/prestige-soft-border.mjs';

const G = 10;
const site = { biome: 'mountain' };
function flatWorld() {
  const changed = new Map(), pack2 = new Map(), edits = new Set();
  const world = {
    get: (x, y, z) => changed.get(worldKey(x, y, z)) ?? (y > G ? BLOCK.AIR : y === G ? BLOCK.GRASS : BLOCK.DIRT),
    getPack2State: (x, y, z) => pack2.get(worldKey(x, y, z)) ?? null,
    base: { edits, naturalUnderworldCutAt: () => false, environmentCaves: { get: () => undefined },
      generationProfile: { generator: 'unit-flat' } },
  };
  return { world, changed, pack2, edits };
}
// A 7 x 5 parcel at (0, 0) with setback 1, door on the north side at x = 3, a 3-cell lane north and a short road.
const parcel = () => ({ bounds: { min: [-1, G + 1, -1], max: [8, G + 9, 6] }, footprint: { min: [0, 0], max: [7, 5] }, setback: 1,
  facing: 'north', threshold: [3, G + 1, 0], lip: [3, G + 1, -1], lanes: [[3, G + 1, -2], [3, G + 1, -3], [3, G + 1, -4]],
  writes: [[2, G, 2]] });
const columns = proof => proof.columns.map(([column]) => column);

test('margin geometry: footprint, door corridor, lanes and writes stay hard; side and back grass may be soft', () => {
  const p = parcel();
  assert.equal(softMarginGeometry(p, 2, 2), false, 'footprint');
  assert.equal(softMarginGeometry(p, 9, 2), false, 'outside bounds');
  assert.equal(softMarginGeometry(p, 3, -1), false, 'threshold lip');
  assert.equal(softMarginGeometry(p, 3 + doorCorridor, -1), false, 'door corridor');
  assert.equal(softMarginGeometry(p, 3 + doorCorridor + 1, -1), true, 'front margin beyond the corridor');
  assert.equal(softMarginGeometry(p, 7, 2), true, 'east side margin');
  assert.equal(softMarginGeometry(p, -1, 5), true, 'back corner');
  assert.equal(softMarginGeometry({ ...p, writes: [[7, G, 2]] }, 7, 2), false, 'a cut, fill, landing or paver column');
  assert.equal(softMarginGeometry({ ...p, lanes: [...p.lanes, [8, G + 1, 2]] }, 7, 2), false, 'next to a road cell');
  assert.equal(softMarginGeometry({ ...p, facing: 'up' }, 7, 2), false, 'unknown facing');
});

test('a soft border needs a complete typed plan and untouched plain grass with nothing on it', () => {
  const { world, changed, pack2, edits } = flatWorld();
  for (const broken of [{ setback: 0 }, { setback: maxSharedYardDepth + 1 }, { lanes: [] }, { writes: undefined },
    { footprint: { min: [1, 0], max: [7, 5] } }, { facing: undefined }, { threshold: null }])
    assert.equal(proveSoftYardBorder(world, site, { ...parcel(), ...broken }), null, JSON.stringify(broken));
  changed.set(worldKey(7, G, 1), BLOCK.STONE);         // not grass
  pack2.set(worldKey(7, G + 1, 2), { id: 9999 });      // a fence post or paver on the column
  edits.add(worldKey(7, G, 3));                        // a player's edit
  changed.set(worldKey(-1, G + 2, 2), BLOCK.WOOD);     // something standing above the grass
  const proof = proveSoftYardBorder(world, site, parcel());
  assert.ok(isSoftYardBorderProof(proof));
  const soft = columns(proof);
  for (const hard of ['7,1', '7,2', '7,3', '-1,2', '3,-1', '1,-1', '5,-1', '2,2']) assert.ok(!soft.includes(hard), hard);
  for (const ok of ['7,0', '7,4', '7,5', '-1,5', '6,-1', '-1,-1']) assert.ok(soft.includes(ok), ok);
  assert.deepEqual(columns(proveSoftYardBorder(world, site, parcel())), soft, 'deterministic');
  assert.equal(isSoftYardBorderProof({ ...proof }), false, 'a copy is not a proof');
});

test('the shared edge rechecks the world and refuses forged, absent, contested or deeper claims', () => {
  const { world, changed, pack2, edits } = flatWorld();
  const proof = proveSoftYardBorder(world, site, parcel());
  assert.equal(openSharedYardEdge(world, site, []), null);
  assert.equal(openSharedYardEdge(world, site, [{ ...proof }]), null, 'forged proof');
  assert.equal(openSharedYardEdge(world, site, [proof, { columns: [] }]), null, 'one forged proof spoils the set');
  const edge = openSharedYardEdge(world, site, [proof]);
  assert.ok(isSharedYardEdge(edge) && !isSharedYardEdge({ allows: () => true }));
  assert.equal(edge.allows(7, 2), true);
  assert.equal(edge.allows(6, 2), false, 'inside the footprint (a deeper overlap)');
  assert.equal(edge.allows(3, -1), false, 'door');
  changed.set(worldKey(7, G, 2), BLOCK.STONE);
  assert.equal(edge.allows(7, 2), false, 'no longer grass');
  changed.delete(worldKey(7, G, 2));
  pack2.set(worldKey(7, G + 1, 2), { id: 9999 });
  assert.equal(edge.allows(7, 2), false, 'a fence was built later');
  pack2.clear();
  edits.add(worldKey(7, G + 1, 2));
  assert.equal(edge.allows(7, 2), false, 'a player edited it later');
  edits.clear();
  changed.set(worldKey(7, G + 1, 2), BLOCK.GRASS);
  assert.equal(edge.allows(7, 2), false, 'the ground was raised');
  changed.clear();
  assert.equal(edge.allows(7, 2), true, 'restored');
  // Two neighbors claiming the same column: neither parcel's edge, so hard.
  const other = proveSoftYardBorder(world, site, { ...parcel(), bounds: { min: [7, G + 1, -1], max: [16, G + 9, 6] },
    footprint: { min: [8, 0], max: [15, 5] }, threshold: [11, G + 1, 0], lip: [11, G + 1, -1],
    lanes: [[11, G + 1, -2], [11, G + 1, -3], [11, G + 1, -4]], writes: [] });
  const both = openSharedYardEdge(world, site, [proof, other]);
  assert.equal(both.allows(7, 2), false);
  assert.equal(both.allows(-1, 2), true);
});

test('the receiver takes a shared edge only from this policy and only in Prestige mode', () => {
  const edge = openSharedYardEdge(flatWorld().world, site, [proveSoftYardBorder(flatWorld().world, site, parcel())]);
  assert.deepEqual(prepareHillsideReceiver({ sharedYardEdge: { allows: () => true }, prestige: true }), { ok: false, reason: 'hillside-input' });
  assert.deepEqual(prepareHillsideReceiver({ sharedYardEdge: edge, prestige: false }), { ok: false, reason: 'hillside-input' });
});
