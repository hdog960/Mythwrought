import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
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
import { ENVIRONMENT_GROUND, VEILREACH_GENERATOR, VEILREACH_V1_GENERATOR,
  WORLD_ASCENSION_PEAKS_GENERATOR, WORLD_ASCENSION_SANDS_GENERATOR, WORLD_ASCENSION_WILDS_GENERATOR } from '../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { pack2WaterSectionVertices } from '../src/pack2-integration.mjs';
import { surveyDesertBasin } from '../src/world-ascension/dry-basin.mjs';
import { createAscensionWildsLandmarks } from '../src/world-ascension/wilds-landmarks.mjs';

const ascension = 'mythwrought-world-ascension-v1';

test('the natural Frostbound pond uses the original water owner under mineable ice', () => {
  const seed = 180, water = [119, 4, 347], ice = [119, 5, 347];
  const profile = fourRegionProfile(seed, ascension);
  const base = new FourRegionWorld(seed, profile), world = new Pack2LiveWorld(base);
  const historic = new FourRegionWorld(seed, fourRegionProfile(seed, VEILREACH_GENERATOR));
  assert.equal(world.get(...ice), 275);
  assert.equal(historic.get(...ice), BLOCK.AIR);
  assert.equal(world.get(...water), 76);
  assert.equal(world.getPack2State(...water)?.source, true);
  assert.equal(world.pack2WaterSectionEntries(7, 21, 0).length, 60);
  assert.equal(world.pack2WaterSectionEntries(7, 22, 0).length, 26);
  assert.ok(pack2WaterSectionVertices(world, 7, 21, 0).byteLength > 0);
  assert.deepEqual(raycast(world, [119.5, 6.8, 347.5], [0, -1, 0], 4)?.hit, ice);
  assert.equal(world.set(...ice, BLOCK.AIR), true);
  const reopened = new Pack2LiveWorld(restoreFourRegionWorld(base.save(), profile));
  assert.deepEqual(reopened.base.save().edits, [[...ice, BLOCK.AIR]]);
  assert.equal(reopened.get(...ice), BLOCK.AIR);
  assert.equal(reopened.getPack2State(...water)?.source, true);
  assert.deepEqual(raycast(reopened, [119.5, 6.8, 347.5], [0, -1, 0], 4)?.hit, [119, 3, 347]);
});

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
  const floor = world.get(150, -32, 128);
  assert.notEqual(floor, BLOCK.WOOD);
  assert.ok(world.set(150, -32, 128, BLOCK.WOOD));
  assert.equal(naturalCaveCorridor(world, chamberPose), false);
  assert.ok(world.set(150, -32, 128, floor));
  assert.equal(naturalCaveCorridor(world, chamberPose), true);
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

test('the Shattered Peaks profile preserves v1, retained regions and exact peak meshes', () => {
  const seed = 180, crest = [-528, 127, 0];
  const [x, y, z] = crest;
  const historic = new FourRegionWorld(seed, fourRegionProfile(seed, ascension));
  const profile = fourRegionProfile(seed, WORLD_ASCENSION_PEAKS_GENERATOR);
  const base = new FourRegionWorld(seed, profile), world = new Pack2LiveWorld(base);

  assert.equal(historic.get(...crest), BLOCK.AIR);
  assert.equal(historic.set(...crest, BLOCK.WOOD), true);
  const v1Save = historic.save();
  const v1Reopened = restoreFourRegionWorld(v1Save, historic.generationProfile);
  assert.deepEqual(v1Reopened.save(), v1Save);
  assert.equal(v1Reopened.get(...crest), BLOCK.WOOD);
  assert.equal(v1Reopened.set(...crest, BLOCK.AIR), true);
  assert.deepEqual(v1Reopened.save().edits, []);
  assert.deepEqual(base.upperSourceProfile, historic.upperSourceProfile);
  assert.equal(world.get(119, 5, 347), 275);
  assert.equal(world.getPack2State(119, 4, 347)?.source, true);
  assert.equal(world.get(150, -31, 128), BLOCK.AIR);

  const material = world.get(...crest);
  assert.equal(material, 505);
  assert.notEqual(world.get(x, 19, z), BLOCK.AIR);
  assert.notEqual(world.get(x, 20, z), BLOCK.AIR);
  assert.equal(world.get(x, y + 1, z), BLOCK.AIR);
  assert.equal(collides(world, x + .5, y + .99, z + .5), true);
  assert.equal(collides(world, x + .5, y + 1, z + .5), false);
  assert.deepEqual(raycast(world, [x + .5, y + 2, z + .5], [0, -1, 0], 3)?.hit, crest);

  const legacy = chunkWindow(x + .5, z + .5, 2).map(chunk => ({ ...chunk, section: 0 }));
  for (const feet of [9, y + 1]) {
    const player = { x: x + .5, feet, z: z + .5 };
    const owners = planHeightStream(world, player, legacy);
    assert.equal(owners.length, 25);
    assert.equal(owners.filter(owner => owner.section > 0 && owner.occupied).length, UPPER_GPU_OWNERS);
    assert.ok(physicalBodyRegions(player).every(body => owners.some(({ cx, cz, section }) =>
      runtimeMeshKey(cx, cz, section) === body.key)));
  }
  const { cx, cz, section } = physicalRegionAt(...crest);
  const ground = meshChunk(base, cx, cz, 0), summit = meshChunk(base, cx, cz, section + 1);
  const hash = vertices => createHash('sha256').update(new Uint8Array(vertices.buffer,
    vertices.byteOffset, vertices.byteLength)).digest('hex');
  assert.equal(hash(ground), '2d93125264065ecd8bdf40a6b7155d7909e3cc63a458c26eadb6140e7e36c846');
  assert.equal(hash(summit), 'ce9723e6a5bb90b9ed568b6fa61529b4691968d8307d6de9b201b959f8e5578d');
  assert.equal(validateUpperSectionGeometry(summit, new Float32Array()), summit.byteLength);
  assert.equal(world.set(...crest, BLOCK.AIR), true);
  const saved = world.save();
  const reopened = restoreFourRegionWorld(saved, profile);
  assert.equal(reopened.generationProfile.generator, WORLD_ASCENSION_PEAKS_GENERATOR);
  assert.deepEqual(reopened.save(), { schema: 1, seed, edits: [[...crest, BLOCK.AIR]] });
  assert.equal(reopened.get(...crest), BLOCK.AIR);
  assert.equal(reopened.set(...crest, material), true);
  assert.deepEqual(reopened.save().edits, []);
});

test('Forgotten Sands v3 mounts the signed Dry Basins while v2 retains its original terrain', () => {
  const cases = [
    { seed: -743, x: 619, z: -108, cuts: 746, digest: '3e90c27441f74e0a3204fc81c8178d69fec41c78621acd45d867348a7d8ca27e' },
    { seed: 10301, x: 454, z: -149, cuts: 721, digest: 'c97071cd93491d8cbdab14f7ed06642d5a76104dd2e6414f2f0d79bea37eeb26' },
  ];
  for (const { seed, x, z, cuts, digest } of cases) {
    const v2 = new FourRegionWorld(seed, fourRegionProfile(seed, WORLD_ASCENSION_PEAKS_GENERATOR));
    const profile = fourRegionProfile(seed, WORLD_ASCENSION_SANDS_GENERATOR);
    const world = new FourRegionWorld(seed, profile);
    const plan = surveyDesertBasin(v2, { x, z, axis: 'z' });
    assert.equal(plan.cells.length, cuts);
    assert.equal(createHash('sha256').update(JSON.stringify(plan)).digest('hex'), digest);
    for (const cell of plan.cells) {
      assert.notEqual(v2.get(...cell), BLOCK.AIR);
      assert.equal(world.get(...cell), BLOCK.AIR);
    }
    for (const floor of plan.floors) assert.equal(world.get(...floor), v2.get(...floor));
    const route = plan.route.map(([x, feet, z]) => ({ x, feet, z }));
    assert.equal(traverseRetainedDescent(world, route).reached, 29);
    assert.equal(traverseRetainedDescent(world, route.toReversed()).reached, 29);
    assert.deepEqual(world.save(), v2.save());

    const cell = plan.cells[0], stock = v2.get(...cell);
    assert.equal(world.set(...cell, stock), true);
    const restored = restoreFourRegionWorld(world.save(), profile);
    assert.deepEqual(restored.save(), { schema: 1, seed, edits: [[...cell, stock]] });
    assert.equal(restored.get(...cell), stock);
    assert.equal(restored.set(...cell, BLOCK.AIR), true);
    assert.deepEqual(restored.save().edits, []);
    assert.equal(v2.get(...cell), stock);
    assert.deepEqual(v2.save().edits, []);
  }
});

test('Wilds v4 adds the signed Runestone Circle and retains the v3 Dry Basin save baseline', () => {
  const seed = -743, runestone = [-187, 7, -584], basin = [619, 6, -108];
  const priorProfile = fourRegionProfile(seed, WORLD_ASCENSION_SANDS_GENERATOR);
  const profile = fourRegionProfile(seed, WORLD_ASCENSION_WILDS_GENERATOR);
  const v3 = new FourRegionWorld(seed, priorProfile), v4 = new FourRegionWorld(seed, profile);
  assert.equal(v3.get(...runestone), BLOCK.AIR);
  assert.equal(v4.get(...runestone), ENVIRONMENT_GROUND.slate);
  assert.equal(v3.get(...basin), BLOCK.AIR);
  assert.equal(v4.get(...basin), BLOCK.AIR);
  for (const world of [v3, v4]) {
    assert.equal(world.set(...basin, BLOCK.STONE), true);
    const reopened = restoreFourRegionWorld(world.save(), world.generationProfile);
    assert.equal(reopened.get(...basin), BLOCK.STONE);
    assert.deepEqual(reopened.save().edits, [[...basin, BLOCK.STONE]]);
  }
});

test('a high supported Wilds landmark registers only the existing first upper section', () => {
  const profile = fourRegionProfile(-743, WORLD_ASCENSION_WILDS_GENERATOR);
  const floor = 18, x = 102, z = -807;
  const terrain = (x, y, z) => y === floor ? ENVIRONMENT_GROUND.woodlandLoam : y < floor ? BLOCK.STONE : BLOCK.AIR;
  const world = { seed: profile.seed, _columnPlan: () => new Map([[floor, ENVIRONMENT_GROUND.woodlandLoam]]),
    environmentCaves: { get: () => undefined }, naturalUnderworldCutAt: () => false };
  const source = createAscensionWildsLandmarks(world, terrain);
  const first = runtimeMeshKey(6, -51, 1);
  assert.equal(source.occupied(first), true);
  assert.equal(source.occupied(runtimeMeshKey(6, -51, 2)), false);
  assert.equal(source.get(x, 20, z), ENVIRONMENT_GROUND.gneiss);
  const view = { seed: profile.seed, generationProfile: profile, get: (x, y, z) => source.get(x, y, z) ?? terrain(x, y, z) };
  const vertices = meshChunk(view, 6, -51, 1);
  assert.ok(vertices.length > 0);
  assert.equal(validateUpperSectionGeometry(vertices, new Float32Array()), vertices.byteLength);
});
