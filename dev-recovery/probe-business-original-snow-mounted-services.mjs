import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';

const [candidate, evidence, output] = process.argv.slice(2);
const root = pathToFileURL(`${candidate}/`);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const [reviewModule, placement, repair, owners, profile, environment, pack2, ecosystem, query,
  height, actors, traversal, physics, liveGame, epoch, shelter, voxel] = await Promise.all([
  'assets/civilization/seed38612-v55-snow/review.mjs',
  'src/civilization/placement-stage.mjs', 'src/civilization/placement-save-repair.mjs',
  'src/civilization/settlement-materializer.mjs', 'src/manual-biomes/profile-world.mjs',
  'src/environment-ground.mjs', 'src/pack2-world.mjs', 'src/mobs/ecosystem-world-geometry.mjs',
  'src/mobs/world-query.mjs', 'src/world-height.mjs', 'src/world-ascension/aetherwilds-workplace-actors.mjs',
  'tools/civilization/resident-route-traversal.mjs', 'src/living-underworld/retained-switchback-descent-route.mjs',
  'src/mobs/live-game.mjs', 'src/mobs/source-edit-epoch.mjs', 'src/civilization/icetrail-animal-shelter.mjs', 'src/voxel.mjs',
].map(path => import(new URL(path, root))));
const [archive, frost, houses, stable] = await Promise.all([
  'v814-snow-38612-supplemental-stage.json.gz', 'v819-native-snow-38612-frostmug.json',
  'v819-native-snow-38612-residents.json', 'v819-native-snow-38612-icetrail.json',
].map(async path => {
  const bytes = await readFile(`${evidence}/${path}`);
  return JSON.parse(path.endsWith('.gz') ? gunzipSync(bytes) : bytes);
}));
const { review } = reviewModule;
const { seed, generator, site } = review.scope;
const sharedGenerator = environment.WORLD_ASCENSION_VERDANT_FRONTIER_GENERATOR;
assert.equal(digest(archive.placement), review.placementSha256);
assert.equal(digest(archive.paved), review.pavedStageSha256);
assert.ok(placement.consecutiveVillageRoadStages(archive.placement, archive.paved, review.scope));
assert.equal(frost.stage, review.pavedStageSha256);
assert.equal(houses.pavedStageSha256, review.pavedStageSha256);
assert.equal(stable.paving, review.pavedStageSha256);
const { stage } = placement.openVillagePlacementStage(archive.paved, review.scope);
const { staged, road } = stage;
const includePack3 = Object.hasOwn(staged, 'pack3');
const actor = actors.ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:seed-trader').species;
const stablePlot = stage.plots.find(plot => plot.canonicalId === stable.stable);
assert.equal(stablePlot.sourceVersion, stable.sourceVersion);
const originalBytes = JSON.stringify(staged);

function inspect(generator) {
  const storage = repair.draftVillagePlacementStorage(seed, staged);
  const base = profile.restoreFourRegionWorld(JSON.parse(staged.base[0]), profile.fourRegionProfile(seed, generator));
  const { world, recovered } = pack2.loadPack2LiveWorld(storage, base);
  assert.equal(recovered, false);
  const layers = owners.mountSettlementConstruction(world, storage, { includePack3 });
  const stableSource = epoch.createMobSourceRevision(world);
  const native = () => ({
    base: world.save(), pack2: world.pack2Snapshot(), manual14: layers.manual14.layer.snapshot(),
    pack5: layers.pack5.layer.snapshot(), pack3: layers.pack3?.runtime.serialize() ?? null,
  });
  const before = native();
  assert.equal(JSON.stringify(before.base), staged.base[0]);
  assert.equal(JSON.stringify(before.pack2), staged.pack2[0]);
  assert.equal(JSON.stringify(before.manual14), staged.manual14[0]);
  assert.equal(JSON.stringify(before.pack5), staged.pack5[0]);
  assert.equal(before.pack3, staged.pack3?.[0] ?? null);
  const worldQuery = query.createWorldQuery(ecosystem.createM7MobCollisionReader(world),
    { resident: () => true, sectionAt: height.runtimeSectionForY });
  const play = route => {
    const positions = route.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
    const forward = physics.traverseRetainedDescent(world, positions);
    const reverse = physics.traverseRetainedDescent(world, positions.toReversed());
    assert.ok(forward.ok && reverse.ok, JSON.stringify({ generator, forward, reverse }));
    return { forward, reverse };
  };
  const walk = route => {
    const forward = traversal.walkResidentRoute(worldQuery, route, seed, actor);
    const reverse = traversal.walkResidentRoute(worldQuery, route.toReversed(), seed, actor);
    assert.ok(forward.ok && reverse.ok, JSON.stringify({ generator, forward, reverse }));
    return { forward, reverse };
  };
  const frostRoute = { route: frost.result.route.length, player: play(frost.result.route), resident: walk(frost.result.route) };
  assert.deepEqual(frostRoute.resident, { forward: frost.result.forward, reverse: frost.result.reverse });
  const bedrooms = houses.homes.map(({ home, routeSha256, player, resident }) => {
    assert.equal(digest(JSON.stringify(home.route)), routeSha256);
    const bed = world.pack5Layer.cell(home.bed);
    assert.equal(bed.symbolicId, 'pack5:082');
    assert.equal(bed.variant, home.bedVariant);
    assert.equal(bed.rotation, home.bedRotation);
    assert.deepEqual(play(home.route), player);
    assert.deepEqual(walk(home.route), resident);
    return { id: home.id, bed: home.bed, route: home.route.length, routeSha256, player, resident };
  });
  const pens = stable.observations.map(({ position, roof, animal, shelter: name }) => {
    const player = [position[0], position[1], position[2] + 1.5];
    const eye = [player[0], player[1] + 1.55, player[2]];
    const aim = [0, -.9, -1.5];
    const direction = aim.map(value => value / Math.hypot(...aim));
    const observe = (mob, query) => shelter.observeIcetrailRoof(world, stablePlot.origin, mob, query);
    const penStorage = repair.draftVillagePlacementStorage(seed, staged);
    const ports = { world, seed, storage: penStorage, resident: () => true, biomeAt: () => 'snow',
      skyAt: () => ({ light: .8, dayPhase: 'day' }), caveAt: () => ({ underground: false }),
      playerAt: () => player, sourceRevision: stableSource };
    const open = () => liveGame.createLiveMobSession(ports);
    const session = open();
    let id, receipt;
    try {
      id = session.engine.spawn('cow', position);
      assert.ok(id);
      assert.equal(session.ownedAnimalShelter(eye, direction, observe), null);
      assert.equal(session.interact(), 'Cow tamed');
      receipt = session.ownedAnimalShelter(eye, direction, observe);
      assert.equal(receipt.animal, animal);
      assert.equal(receipt.shelter, name);
      assert.equal(world.get(...roof), voxel.BLOCK.WOOD);
      assert.equal(world.set(...roof, voxel.BLOCK.AIR), true);
      try { assert.equal(session.ownedAnimalShelter(eye, direction, observe), null); }
      finally { assert.equal(world.set(...roof, voxel.BLOCK.WOOD), true); }
      assert.deepEqual(session.ownedAnimalShelter(eye, direction, observe), receipt);
      assert.equal(session.save(), true);
    } finally { session.dispose(); }
    const cold = open();
    try {
      assert.ok(cold.engine.get(id));
      assert.deepEqual(cold.ownedAnimalShelter(eye, direction, observe), receipt);
    } finally { cold.dispose(); }
    return { position, roof, receipt, exactCold: true };
  });
  const roadDigest = digest(JSON.stringify(road.map(({ at: [x, y, z] }) =>
    [[x, y, z], world.get(x, y, z), world.get(x, y + 1, z), world.get(x, y + 2, z),
      world.getPack2State(x, y, z) ?? null])));
  assert.deepEqual(native(), before);
  assert.equal(JSON.stringify(repair.readVillagePlacementSave(storage, seed, { includePack3 })), originalBytes);
  return { frostRoute, bedrooms, pens, roadCells: road.length, roadDigest,
    mountedSha256: digest(JSON.stringify(before)), oldReviewBytesExact: true };
}

const original = inspect(generator);
const shared = inspect(sharedGenerator);
assert.deepEqual(shared, original);
const report = { seed, site, generator, sharedGenerator, reviewedPlacementSha256: review.placementSha256,
  reviewedPavedSha256: review.pavedStageSha256, ...shared,
  scope: 'Read-only mounted construction comparison with isolated stock creature ownership; original review remains bound to v55' };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ seed, site, original: generator, candidate: sharedGenerator, frost: shared.frostRoute.route,
  bedrooms: shared.bedrooms.map(home => home.route), pens: shared.pens.length, road: shared.roadCells,
  exactMountedStorage: shared.oldReviewBytesExact, report: digest(JSON.stringify(report, null, 2) + '\n') }));
