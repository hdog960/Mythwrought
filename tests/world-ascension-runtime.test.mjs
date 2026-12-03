import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, chunkWindow, collides, meshChunk, raycast } from '../src/voxel.mjs';
import { sectionChunkRadius, sectionWindow, surfaceOpeningNearby } from '../src/depth.mjs';
import { physicalBodyRegions, physicalRegionAt, runtimeMeshKey } from '../src/world-height.mjs';
import { planHeightStream } from '../src/world-height-stream.mjs';
import { UPPER_GPU_OWNERS, validateUpperSectionGeometry } from '../src/world-height-budget.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { createCandidateScene } from '../src/nonblock/candidate-scene.mjs';
import { planEnvironmentalScenery } from '../src/nonblock/staged-habitats.mjs';
import { naturalCaveCorridor } from '../src/exploration-cues.mjs';
import { ENVIRONMENT_GROUND, VEILREACH_GENERATOR, VEILREACH_V1_GENERATOR } from '../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../src/manual-biomes/profile-world.mjs';

const ascension = 'mythwrought-world-ascension-v1';

test('World Ascension keeps a distinct canonical profile and reopens edits against it', () => {
  const seed = -743, point = [120, 7, 45];
  const old = new FourRegionWorld(seed, fourRegionProfile(seed, VEILREACH_GENERATOR));
  const historicBytes = JSON.stringify(old.save());
  const world = new FourRegionWorld(seed, fourRegionProfile(seed, ascension));
  assert.equal(world.generationProfile.generator, ascension);
  assert.deepEqual(world.upperSourceProfile, old.upperSourceProfile);
  assert.ok(world.set(...point, BLOCK.WOOD));
  const saved = JSON.stringify(world.save());
  const reopened = restoreFourRegionWorld(JSON.parse(saved), world.generationProfile);
  assert.equal(reopened.get(...point), BLOCK.WOOD);
  assert.equal(JSON.stringify(reopened.save()), saved);
  assert.equal(JSON.stringify(old.save()), historicBytes);
});

test('restored desert caps participate in the actual profile edit baseline', () => {
  const seed = -743, cap = [400, 8, -150];
  const old = new FourRegionWorld(seed, fourRegionProfile(seed, VEILREACH_GENERATOR));
  const profile = fourRegionProfile(seed, ascension), world = new FourRegionWorld(seed, profile);
  assert.equal(old.get(...cap), 256);
  assert.equal(world.get(...cap), 261);
  assert.equal(world.set(...cap, 256), true);
  const reopened = restoreFourRegionWorld(world.save(), profile);
  assert.deepEqual(reopened.save().edits, [[...cap, 256]]);
  assert.equal(reopened.get(...cap), 256);
  assert.equal(reopened.set(...cap, 261), true);
  assert.deepEqual(reopened.save().edits, []);
});

test('historical Veilreach profiles keep their own baseline and source identity', () => {
  const seed = 10301;
  for (const generator of [VEILREACH_V1_GENERATOR, VEILREACH_GENERATOR]) {
    const profile = fourRegionProfile(seed, generator), world = new FourRegionWorld(seed, profile);
    assert.ok(world.set(22, 12, 11, BLOCK.WOOD));
    const saved = world.save();
    const reopened = restoreFourRegionWorld(saved, profile);
    assert.deepEqual(reopened.generationProfile, profile);
    assert.deepEqual(reopened.save(), saved);
    assert.equal(reopened.get(22, 12, 11), BLOCK.WOOD);
  }
});

test('Frostbound snow drifts are natural terrain in ordinary Ascension saves', () => {
  const seed = 179, drift = [-260, 9, 308], foundation = [-260, 8, 308];
  const historic = new FourRegionWorld(seed, fourRegionProfile(seed, VEILREACH_GENERATOR));
  const profile = fourRegionProfile(seed, ascension), world = new FourRegionWorld(seed, profile);
  assert.equal(historic.get(...foundation), 272);
  assert.equal(historic.get(...drift), BLOCK.AIR);
  assert.equal(world.get(...foundation), 278);
  assert.equal(world.get(...drift), 272);
  assert.ok(world.set(...drift, BLOCK.AIR));
  const reopened = restoreFourRegionWorld(world.save(), profile);
  assert.equal(reopened.get(...drift), BLOCK.AIR);
  assert.deepEqual(reopened.save().edits, [[...drift, BLOCK.AIR]]);
});

test('Enchanted Wilds moss uses the canonical terrain and keeps the original loam saveable', () => {
  const seed = -743, cap = [-264, 8, -632];
  const { woodlandLoam, woodlandMoss } = ENVIRONMENT_GROUND;
  const profile = fourRegionProfile(seed, ascension), world = new FourRegionWorld(seed, profile);
  const historic = new FourRegionWorld(seed, fourRegionProfile(seed, VEILREACH_GENERATOR));
  assert.equal(historic.get(...cap), woodlandLoam);
  assert.equal(world.get(...cap), woodlandMoss);
  assert.equal(world.get(cap[0], cap[1] - 1, cap[2]), historic.get(cap[0], cap[1] - 1, cap[2]));
  assert.ok(world.set(...cap, woodlandLoam));
  const reopened = restoreFourRegionWorld(world.save(), profile);
  assert.equal(reopened.get(...cap), woodlandLoam);
  assert.deepEqual(reopened.save().edits, [[...cap, woodlandLoam]]);
});

test('the shared Ascension streamer retains the player and floor within 25 cave owners', () => {
  const seed = -743, world = new FourRegionWorld(seed, fourRegionProfile(seed, ascension));
  const historic = new FourRegionWorld(seed, fourRegionProfile(seed, VEILREACH_GENERATOR));
  const [x, z] = [-119, 64], mouth = [x, -3, z];
  assert.equal(world.get(...mouth), BLOCK.AIR);
  assert.equal(historic.get(...mouth), BLOCK.AIR);
  assert.equal(surfaceOpeningNearby(world, x, z, 0), true);
  assert.equal(surfaceOpeningNearby(historic, x, z, 0), false);
  assert.ok(world.set(x, -4, z, BLOCK.STONE));
  assert.equal(surfaceOpeningNearby(world, x, z, 0), false);
  assert.ok(world.set(x, -4, z, BLOCK.AIR));
  assert.deepEqual(world.save().edits, []);
  for (const [feet, shaft] of [[-2.99, true], [-4, false], [-18.1, false], [-179.99, false]]) {
    const player = { x: -16.08, feet, z: -32.08 };
    const sections = sectionWindow(feet, shaft);
    const stock = sections.flatMap(section => chunkWindow(player.x, player.z, sectionChunkRadius(section, sections[0]))
      .map(chunk => ({ ...chunk, section })));
    const selected = new Set(planHeightStream({ base: world }, player, stock)
      .map(({ cx, cz, section }) => runtimeMeshKey(cx, cz, section)));
    assert.equal(selected.size, 25);
    for (const { key } of physicalBodyRegions(player)) assert.ok(selected.has(key), key);
    const floor = physicalRegionAt(Math.floor(player.x), Math.floor(feet - .02), Math.floor(player.z));
    assert.ok(selected.has(floor.key), floor.key);
    assert.equal(planHeightStream(historic, player, stock), stock);
  }
});

test('the generated starting-region Underworld route is walkable and uses schema-1 terrain edits', () => {
  const seed = 180, cut = [66, 6, 151];
  const profile = fourRegionProfile(seed, ascension), world = new FourRegionWorld(seed, profile);
  const historic = new FourRegionWorld(seed, fourRegionProfile(seed, VEILREACH_GENERATOR));
  const route = [
    [89, -5, 143], [88, -5, 143], [87, -4, 143], [86, -4, 144],
    [85, -3, 144], [84, -3, 144], [83, -2, 145], [82, -2, 145]
  ].map(([x, feet, z]) => ({ x, feet, z }));
  assert.equal(historic.get(...cut), BLOCK.GRASS);
  assert.equal(world.get(...cut), BLOCK.AIR);
  assert.equal(surfaceOpeningNearby(world, 87, 143, 0), true);
  assert.equal(surfaceOpeningNearby(historic, 87, 143, 0), false);
  assert.equal(traverseRetainedDescent(world, route).reached, route.length);
  assert.equal(traverseRetainedDescent(world, route.toReversed()).reached, route.length);
  const hub = { x: 142, feet: -31, z: 128 };
  assert.notEqual(historic.get(150, -31, 128), BLOCK.AIR);
  assert.equal(world.get(150, -31, 128), BLOCK.AIR);
  const chamberPose = { x: 150.5, feet: -31, z: 128.5 };
  assert.equal(naturalCaveCorridor(world, chamberPose), true);
  assert.equal(naturalCaveCorridor(historic, chamberPose), false);
  assert.ok(world.set(150, -31, 128, BLOCK.STONE));
  assert.equal(naturalCaveCorridor(world, chamberPose), false);
  assert.ok(world.set(150, -31, 128, BLOCK.AIR));
  for (const [dx, dz] of [[1, 0], [0, 1]]) {
    const chamber = Array.from({ length: 9 }, (_, i) => ({ x: hub.x + i * dx, feet: hub.feet, z: hub.z + i * dz }));
    assert.equal(traverseRetainedDescent(world, chamber).reached, chamber.length);
    assert.equal(traverseRetainedDescent(world, chamber.toReversed()).reached, chamber.length);
  }
  assert.deepEqual(world.save().edits, []);
  assert.ok(world.set(...cut, BLOCK.GRASS));
  const saved = world.save();
  const reopened = restoreFourRegionWorld(saved, profile);
  assert.deepEqual(reopened.save().edits, [[...cut, BLOCK.GRASS]]);
  assert.equal(reopened.get(...cut), BLOCK.GRASS);
  assert.ok(reopened.set(...cut, BLOCK.AIR));
  assert.deepEqual(reopened.save().edits, []);
});

test('ordinary Frostbound scenery uses the existing selection and removal sidecar', () => {
  const seed = 179, profile = fourRegionProfile(seed, ascension);
  const world = new FourRegionWorld(seed, profile);
  const layout = planEnvironmentalScenery(world, -16, 20);
  const covers = layout.filter(row => row.sceneId.startsWith('frostbound:s3:'));
  assert.ok(layout.length <= 27);
  assert.deepEqual(new Set(covers.map(({ sceneId }) => sceneId)), new Set([
    'frostbound:s3:frost-lichen', 'frostbound:s3:rimed-seedheads'
  ]));
  const records = new Map();
  const storage = {
    getItem: key => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value),
    removeItem: key => records.delete(key)
  };
  const open = () => createCandidateScene(seed, ascension, layout, {
    storage, blockAt: (...point) => world.get(...point) !== BLOCK.AIR,
    voxelPick: (eye, direction, distance) => raycast(world, eye, direction, distance)
  });
  const scene = open(), { anchor: [x, y, z], sceneId } = covers.find(p => p.sceneId.endsWith('frost-lichen'));
  const direction = [0, -1, 0];
  let selection;
  for (const dx of [.2, .35, .5, .65, .8]) for (const dz of [.2, .35, .5, .65, .8]) {
    const eye = [x + dx, y + 1.5, z + dz], hit = scene.pick(eye, direction);
    if (hit?.sceneId === sceneId) selection = { hit, eye };
  }
  assert.ok(selection);
  assert.ok(scene.breakHit(selection.hit, selection.eye, direction));
  const restored = open();
  assert.equal(restored.visible().some(object => object.instanceKey === selection.hit.instanceKey), false);
  assert.deepEqual(world.save().edits, []);
});

test('Shattered Peaks uses ordinary solid terrain, bounded streaming and schema-1 edits', () => {
  const seed = 180, x = -528, z = 0, crest = [x, 127, z];
  const historic = new FourRegionWorld(seed, fourRegionProfile(seed, VEILREACH_GENERATOR));
  const profile = fourRegionProfile(seed, ascension), world = new FourRegionWorld(seed, profile);
  assert.equal(historic.get(x, 19, z), BLOCK.AIR);
  assert.equal(historic.get(...crest), BLOCK.AIR);
  assert.notEqual(world.get(x, 19, z), BLOCK.AIR);
  assert.notEqual(world.get(x, 20, z), BLOCK.AIR);
  const material = world.get(...crest);
  assert.notEqual(material, BLOCK.AIR);
  assert.equal(world.get(x, 128, z), BLOCK.AIR);
  assert.ok(collides(world, x + .5, 127.99, z + .5));
  assert.equal(collides(world, x + .5, 128, z + .5), false);
  const hit = raycast(world, [x + .5, 129, z + .5], [0, -1, 0], 3);
  assert.deepEqual(hit?.hit, crest);

  for (const feet of [9, 128]) {
    const player = { x: x + .5, feet, z: z + .5 };
    const legacy = chunkWindow(player.x, player.z, 2).map(chunk => ({ ...chunk, section: 0 }));
    const plan = planHeightStream(world, player, legacy);
    const key = ({ cx, cz, section }) => runtimeMeshKey(cx, cz, section);
    assert.equal(plan.length, 25);
    assert.ok(plan.some(owner => owner.section > 0 && owner.occupied));
    assert.ok(plan.filter(owner => owner.section > 0 && owner.occupied).length <= UPPER_GPU_OWNERS);
    assert.ok(physicalBodyRegions(player).every(body => plan.some(owner => key(owner) === body.key)));
  }
  const owner = physicalRegionAt(...crest);
  assert.ok(validateUpperSectionGeometry(
    meshChunk(world, owner.cx, owner.cz, owner.section + 1), new Float32Array()
  ) > 0);
  assert.ok(world.set(...crest, BLOCK.AIR));
  const reopened = restoreFourRegionWorld(world.save(), profile);
  assert.deepEqual(reopened.save().edits, [[...crest, BLOCK.AIR]]);
  assert.equal(reopened.get(...crest), BLOCK.AIR);
  assert.ok(reopened.set(...crest, material));
  assert.deepEqual(reopened.save().edits, []);
});
