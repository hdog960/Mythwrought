import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, baseBlock, VoxelWorld, collides, raycast, worldKey } from '../src/voxel.mjs';
import { sectionForY } from '../src/depth.mjs';
import { meshDepthSection } from '../src/depth-mesh.mjs';
import { FourRegionWorld, fourRegionProfile, M7_ENVIRONMENT_GENERATOR } from '../src/manual-biomes/profile-world.mjs';
import { surveyChamberCrystalDiscovery } from '../src/living-underworld/chamber-crystal-discovery.mjs';
import { engineWantedSections } from '../src/living-underworld/gallery-streaming-working-set.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';

test('four deep crystal clusters leave original chamber floors and both native walking axes usable', () => {
  const seed = 42, source = new FourRegionWorld(seed, fourRegionProfile(seed, M7_ENVIRONMENT_GENERATOR));
  const legacy = new VoxelWorld(seed), saved = JSON.stringify(source.save());
  const originalProtected = (x, y, z) => legacy.naturalAndLandmarkBlock(x, y, z) !== baseBlock(x, y, z, seed);
  const options = { rx: -1, rz: -1, layer: 3, originalProtected };
  const discovery = surveyChamberCrystalDiscovery(source, options);
  assert.ok(discovery);
  assert.equal(discovery.cells.length, 40);
  assert.equal(discovery.roots.length, 16);
  const { chamber, witness, cells } = discovery;
  for (const [x, y, z, id] of cells) {
    assert.equal(chamber.witness.get(x, y, z), BLOCK.AIR);
    assert.equal(witness.get(x, y, z), id);
    assert.ok(Math.abs(x - chamber.hub.x) >= 4 && Math.abs(z - chamber.hub.z) >= 4);
  }
  for (const [x, y, z] of discovery.roots) {
    assert.equal(witness.get(x, y, z), source.get(x, y, z));
    assert.equal(collides(witness, x + .5, y + 1, z + .5), true);
  }
  for (const lane of chamber.routes) {
    assert.equal(traverseRetainedDescent(witness, lane).ok, true);
    assert.equal(traverseRetainedDescent(witness, [...lane].reverse()).ok, true);
  }
  const [x, y, z] = cells.reduce((best, entry) => entry[1] > best[1] ? entry : best);
  assert.equal(y, -175);
  assert.deepEqual(raycast(witness, [x + .5, y + 1.7, z + .5], [0, -1, 0], 3)?.hit, [x, y, z]);
  const focus = chamber.hub, owners = engineWantedSections(Math.floor(focus.x / 16), Math.floor(focus.z / 16), sectionForY(chamber.feet));
  let faces = 0, changed = 0;
  for (const key of owners) {
    const owner = key.split(',').map(Number), before = meshDepthSection(chamber.witness, ...owner), after = meshDepthSection(witness, ...owner);
    if (before.length !== after.length) changed++;
    faces += after.length / 54;
  }
  assert.equal(owners.length, 27);
  assert.ok(changed > 0 && faces < 3500);
  const [a, b, c] = discovery.roots[0], veto = worldKey(a, b, c);
  assert.equal(surveyChamberCrystalDiscovery(source, { ...options,
    originalProtected: (...point) => worldKey(...point) === veto || originalProtected(...point) }), null);
  assert.equal(JSON.stringify(source.save()), saved);
  assert.throws(() => witness.save(), /separate world profile/);
  console.log('LIVING UNDERWORLD CRYSTAL DISCOVERY ' + JSON.stringify({ seed, center: focus, feet: chamber.feet,
    cells: cells.length, owners: owners.length, faces, changed }));
});
