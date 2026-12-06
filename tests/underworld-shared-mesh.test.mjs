import assert from 'node:assert/strict';
import test from 'node:test';
import { createSharedMeshBlockReader, meshDepthSection } from '../src/depth-mesh.mjs';
import { WORLD_ASCENSION_UNDERWORLD_ENTRANCE_GENERATOR as generator } from '../src/environment-ground.mjs';
import { GALLERY_CONSTRUCTION_LIMITS } from '../src/living-underworld/entrance-mesh-costs.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { BLOCK, meshChunk } from '../src/voxel.mjs';

test('one Underworld edit reuses native voxel reads across depth and surface meshes', () => {
  const seed = 180;
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
  const target = [-64, -3, 169];
  const owners = [[-4, 10, 0], [-4, 10, -1], [-5, 10, 0], [-5, 10, -1]];
  const mesh = ([cx, cz, section], read) => section === 0
    ? meshChunk(world, cx, cz, section, read)
    : meshDepthSection(world, cx, cz, section, read);
  const before = owners.map(owner => mesh(owner));
  assert.equal(world.get(...target), BLOCK.STONE);
  assert.equal(world.set(...target, BLOCK.AIR), true);

  let reads = 0;
  const source = { get(x, y, z) { reads++; return world.get(x, y, z); } };
  const independent = owners.map(owner => mesh(owner, source.get.bind(source)));
  const independentReads = reads;
  reads = 0;
  const sharedReader = createSharedMeshBlockReader(source, GALLERY_CONSTRUCTION_LIMITS.originalNaturalReads);
  assert.deepEqual(owners.map(owner => mesh(owner, sharedReader)), independent);
  assert.ok(reads < independentReads);
  assert.ok(reads < GALLERY_CONSTRUCTION_LIMITS.originalNaturalReads);
  assert.notDeepEqual(before, independent);
  assert.deepEqual(world.save().edits, [[...target, BLOCK.AIR]]);
});
