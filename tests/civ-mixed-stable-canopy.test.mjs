import assert from 'node:assert/strict';
import test from 'node:test';
import { resolvePack3BuilderAsset } from '../src/builder-assets/pack3.mjs';
import { inspectRegionalStableShelter, openRegionalAnimalShelter } from '../src/civilization/icetrail-animal-shelter.mjs';
import { originalRegionalStableShelters } from '../src/civilization/original-stable-shelters.mjs';
import { getSpecies } from '../src/mobs/species.mjs';
import { BLOCK } from '../src/voxel.mjs';

const policy = originalRegionalStableShelters.find(entry => entry.canonicalId === 'r1:stable:enchanted-forest:medium:005');
const plot = { canonicalId: policy.canonicalId, sourceVersion: policy.sourceVersion, turns: policy.turns, origin: [46, 21, -30] };
const [baseX, floorY, baseZ] = plot.origin;
const cow = getSpecies('cow');
const query = { grounded: () => true };
const at = ([x, z, height]) => [baseX + x, floorY + height, baseZ + z].join(',');
const occupant = ([x, z]) => ({ species: cow, position: [baseX + x + .5, floorY + 1, baseZ + z + .5] });

function stableWorld(contract = policy) {
  const blocks = new Map(), roofs = new Map();
  for (const [x, z, height, asset = contract.roofAsset, yaw = contract.turns] of contract.columns) {
    blocks.set(at([x, z, 0]), contract.floor);
    if (asset === 'live:wood') blocks.set(at([x, z, height]), BLOCK.WOOD);
    else roofs.set(at([x, z, height]), { id: resolvePack3BuilderAsset(asset, yaw).blockId, yaw });
  }
  const world = { get: (...position) => blocks.get(position.join(',')) ?? BLOCK.AIR,
    pack3Runtime: { get: position => roofs.get(position.join(',')) } };
  return { world, blocks, roofs };
}

test('the original mixed stable recognizes wood and both exact supported shingles', () => {
  const { world } = stableWorld();
  const shelter = openRegionalAnimalShelter(world, [plot], () => true);
  assert.equal(inspectRegionalStableShelter(world, [plot]), true);
  for (const asset of ['live:wood', 'pack3:023', 'pack3:024']) {
    const column = policy.columns.find(row => row[3] === asset);
    assert.deepEqual(shelter(occupant(column), query), { id: policy.canonicalId, label: policy.label });
  }
  assert.equal(openRegionalAnimalShelter(world, [{ ...plot, turns: 1 }], () => true), null);
  assert.equal(openRegionalAnimalShelter(world, [{ ...plot, sourceVersion: 'wrong-original' }], () => true), null);
});

test('mixed shelter columns refuse wrong support, roof material, roof orientation and stale worlds', () => {
  const { world, blocks, roofs } = stableWorld();
  let current = true;
  const shelter = openRegionalAnimalShelter(world, [plot], () => current);
  const wood = policy.columns.find(row => row[3] === 'live:wood');
  const shingle = policy.columns.find(row => row[3] === 'pack3:023');
  const [x, z] = shingle, original = roofs.get(at(shingle));
  roofs.set(at(shingle), { ...original, yaw: (original.yaw + 1) % 4 });
  assert.equal(inspectRegionalStableShelter(world, [plot]), false);
  assert.equal(shelter(occupant(shingle), query), null);
  roofs.set(at(shingle), { ...original, id: resolvePack3BuilderAsset('pack3:024', original.yaw).blockId });
  assert.equal(shelter(occupant(shingle), query), null);
  roofs.set(at(shingle), original);
  blocks.delete(at([x, z, 0]));
  assert.equal(shelter(occupant(shingle), query), null);
  blocks.set(at([x, z, 0]), BLOCK.STONE);
  blocks.set(at(wood), BLOCK.STONE);
  assert.equal(shelter(occupant(wood), query), null);
  blocks.set(at(wood), BLOCK.WOOD);
  assert.equal(inspectRegionalStableShelter(world, [plot]), true);
  current = false;
  assert.equal(shelter(occupant(wood), query), null);
});

test('Stonebridle requires the entire animal footprint to stay inside one original pen', () => {
  const stonebridle = originalRegionalStableShelters.find(entry => entry.canonicalId === 'r1:stable:mountain:small:003');
  const mounted = { canonicalId: stonebridle.canonicalId, sourceVersion: stonebridle.sourceVersion, turns: 0, origin: [0, 0, 0] };
  const blocks = new Map();
  for (const [x, z, roof] of stonebridle.columns) {
    blocks.set([x, 0, z].join(','), BLOCK.STONE);
    blocks.set([x, roof, z].join(','), BLOCK.WOOD);
  }
  const world = { get: (...position) => blocks.get(position.join(',')) ?? BLOCK.AIR };
  const shelter = openRegionalAnimalShelter(world, [mounted], () => true);
  assert.ok(inspectRegionalStableShelter(world, [mounted]));
  for (const [[x, z]] of stonebridle.columnsByPen) {
    assert.deepEqual(shelter({ species: cow, position: [x + .5, 1, z + .5] }, query),
      { id: stonebridle.canonicalId, label: stonebridle.label });
  }
  assert.equal(shelter({ species: cow, position: [8, 1, 16.5] }, query), null);
});

test('Rootlantern receives its four authored pens with the exact northern roof', () => {
  const rootlantern = originalRegionalStableShelters.find(entry => entry.canonicalId === 'r1:stable:enchanted-forest:medium:002');
  const mounted = { ...plot, canonicalId: rootlantern.canonicalId, sourceVersion: rootlantern.sourceVersion, turns: 0 };
  const { world, roofs } = stableWorld(rootlantern);
  const shelter = openRegionalAnimalShelter(world, [mounted], () => true);
  assert.deepEqual(rootlantern.columnsByPen.map(pen => pen.length), [25, 25, 25, 25]);
  assert.ok(inspectRegionalStableShelter(world, [mounted]));
  for (const [column] of rootlantern.columnsByPen) {
    assert.deepEqual(shelter(occupant(column), query), { id: rootlantern.canonicalId, label: rootlantern.label });
  }
  assert.equal(shelter({ species: cow, position: [baseX + 2.25, floorY + 1, baseZ + 3.5] }, query), null);
  const [column] = rootlantern.columns;
  roofs.delete(at(column));
  assert.equal(inspectRegionalStableShelter(world, [mounted]), false);
  assert.equal(shelter(occupant(column), query), null);
  assert.equal(openRegionalAnimalShelter(world, [{ ...mounted, turns: 1 }], () => true), null);
  assert.equal(openRegionalAnimalShelter(world, [{ ...mounted, sourceVersion: 'wrong-original' }], () => true), null);
});
