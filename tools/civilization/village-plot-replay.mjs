import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { WATER_CANDIDATE_ID, waterCell } from '../../src/block-packs/pack-2/water.mjs';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { createManual14SavedBridge } from '../../src/builder-assets/manual14-layer.mjs';
import { meshManual14Chunk } from '../../src/builder-assets/manual14-mesh.mjs';
import { createPack3LiveBridge, pack3OverlayKey } from '../../src/builder-assets/pack3-live.mjs';
import { PACK3_RUNTIME_CHUNK_VERTEX_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { housePositions, placeHouse, placeHouses } from '../../src/civilization/hearth-materializer.mjs';
import { prepareHearthCityCohort, prepareHearthTownCohort, prepareHearthVillageCohort } from '../../src/civilization/cohort-placement.mjs';
import { classifyVillagePlacementRecovery } from '../../src/civilization/placement-recovery.mjs';
import { readVillagePlacementSave, repairVillagePlacementSave, villagePlacementSaveKeys } from '../../src/civilization/placement-save-repair.mjs';
import { villagePlacementWitnessKey, withReconciledVillageWorld, withVillagePlacementOwner } from '../../src/civilization/placement-owner.mjs';
import { encodeVillagePlacementStage, inspectVillagePlacementStage, matchesVillagePlacementPlans, openVillagePlacementStage,
  repairVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { prepareCityRoadPlacement, prepareTownRoadPlacement, prepareVillageRoadPlacement } from '../../src/civilization/road-placement.mjs';
import { pavedRoadPosition, paveVillageRoad, prepareCityRoad, prepareTownRoad, prepareVillageRoad, VILLAGE_ROAD_PAVING_ID }
  from '../../src/civilization/village-road.mjs';
export { pavedRoadPosition } from '../../src/civilization/village-road.mjs';
import { hearthPlotReservation, prepareHearthCityPlacement, prepareHearthTownPlacement, prepareHearthVillagePlacement,
  surveyHearthCityPlot, surveyHearthTownPlot, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { placeVillageTrade, tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { openRedwashCounter } from '../../src/civilization/redwash-counter.mjs';
import { openOasisShoreAccess } from '../../src/civilization/oasis-shore-access.mjs';
import { settlementCellProtected } from '../../src/civilization/site-discovery.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { WORLD_ASCENSION_SANDS_GENERATOR } from '../../src/environment-ground.mjs';
import { FourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage, V8_STORAGE_PREFIX } from '../../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { createMountainV8IsolatedWorld } from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { Pack2LiveWorld, pack2StorageKey, savePack2LiveWorld } from '../../src/pack2-world.mjs';
import { pack2WaterSectionVertices } from '../../src/pack2-integration.mjs';
import { createPack5LiveAdapter } from '../../src/pack5-integration/live-adapter.mjs';
import { pack5SidecarKey } from '../../src/pack5-integration/sidecar-storage.mjs';
import { SAVE_JOURNAL_SUFFIX } from '../../src/persistence.mjs';
import { stepPlayer } from '../../src/physics.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../../src/seeds.mjs';
import { BLOCK, chunkCoord, collides, meshChunk, raycast } from '../../src/voxel.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';
import { UPPER_SECTION_BYTES } from '../../src/world-height-budget.mjs';
import { findVillageOasisWalk, readNaturalOasisWater, surveyVillageOases } from './village-oasis-survey.mjs';

const sha256 = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

function mountConstruction(world, storage, { includePack3 = false } = {}) {
  const pack3 = includePack3 || storage.getItem(pack3OverlayKey(world.seed)) !== null ?
    createPack3LiveBridge(world, storage) : null;
  if (pack3) assert.equal(pack3.blocked, null);
  const manual14 = createManual14SavedBridge(world, storage);
  assert.equal(manual14.blocked, null);
  world.manual14Layer = manual14.layer;
  world.manual14Collision = manual14.collision;
  const pack5 = createPack5LiveAdapter(world, { storage });
  world.pack5Layer = pack5.layer;
  world.pack5Collision = pack5.collision;
  return pack3 ? { manual14, pack5, pack3 } : { manual14, pack5 };
}

const plotUsesPack3 = ({ overlay }) => overlay.staticPlacements.some(cell => cell.asset.startsWith('pack3:'));

function placePositionedHouses(world, layers, plots) {
  if (plots.some(plotUsesPack3)) {
    placeHouses(world, layers, plots);
    return;
  }
  for (const { overlay, plan, at, approachFill } of plots)
    placeHouse(world, layers, overlay, plan, at, approachFill);
}

function walkExterior(world, approach, [doorX, doorY, doorZ], crossing) {
  const [x, feet, z] = approach.at(-1);
  const alongX = x !== doorX;
  const lane = alongX ? 2 : 0;
  const fixed = alongX ? doorZ : doorX;
  assert.ok(approach.every(cell => cell[lane] === fixed));
  const direction = Math.sign(alongX ? doorX - x : doorZ - z);
  assert.notEqual(direction, 0);
  assert.equal(fixed, Math.floor(crossing));
  const yaw = alongX ? direction * Math.PI / 2 : direction === 1 ? 0 : Math.PI;
  const p = { x: alongX ? x + .5 : crossing, feet, z: alongX ? crossing : z + .5, yaw,
    vX: 0, vY: 0, vZ: 0, onGround: true, coyote: 0, jumpBuffer: 0 };
  assert.equal(collides(world, p.x, p.feet, p.z), false);
  const from = [p.x, feet, p.z];
  const inside = (alongX ? doorX : doorZ) + Number(direction > 0);
  const progress = () => direction * ((alongX ? p.x : p.z) - inside);
  let frames = 0, stepUps = 0;
  for (; frames < 180 && progress() < 0; frames++) {
    const action = stepPlayer(world, p, { forward: 1 }, 1 / 60);
    assert.equal(action.hitWall, false, 'Native approach blocked at ' + JSON.stringify(p));
    if (action.stepped) stepUps++;
  }
  assert.ok(progress() >= 0 && Math.abs(p.feet - doorY) < .01 && p.onGround, 'Native approach did not reach the entrance');
  assert.equal(collides(world, p.x, p.feet, p.z), false);
  return { frames, stepUps, from, to: [p.x, p.feet, p.z] };
}

function memoryStorage() {
  const entries = new Map();
  return {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, String(value)),
    removeItem: key => entries.delete(key),
    key: index => [...entries.keys()][index] ?? null,
    get length() { return entries.size; },
  };
}

export function probeNaturalHearthEntrance(world, overlay, candidate, hearthsDoorCrossing, onRefusal) {
  const draft = new Pack2LiveWorld(new FourRegionWorld(world.seed, world.base.generationProfile));
  const layers = mountConstruction(draft, memoryStorage(), { includePack3: plotUsesPack3({ overlay }) });
  const { plan, approaches, approachFill } = candidate;
  const position = housePositions(overlay, plan);
  placeHouse(draft, layers, overlay, plan, position.at, approachFill);
  try {
    walkHouse(draft, { overlay, plan, approach: approaches[0], ...position }, hearthsDoorCrossing);
    return true;
  } catch (error) {
    if (error.code === 'ERR_ASSERTION' && error.message.startsWith('Native approach ')) {
      onRefusal?.(error.message);
      return false;
    }
    throw error;
  }
}

export function probeNaturalTradeEntrance(world, source, candidate) {
  const { blueprint, traceTradeNavigation, expectedNavigation } = source;
  const { plan, approaches } = candidate;
  const draft = new Pack2LiveWorld(new FourRegionWorld(world.seed, world.base.generationProfile));
  const layers = mountConstruction(draft, memoryStorage());
  const orient = tradePlacementTransform(blueprint, plan);
  const doors = placeVillageTrade(draft, layers, blueprint, candidate, orient);
  try {
    verifyTradeTravel(draft, { blueprint, plan, approaches, orient, ...doors }, traceTradeNavigation, expectedNavigation);
    return true;
  } catch (error) {
    if (error.code === 'ERR_ASSERTION' && error.message.startsWith('Native approach ')) return false;
    throw error;
  }
}

export function storageForVillageImage(seed, image, storage = memoryStorage()) {
  storage.setItem(SELECTED_SEED_KEY, String(seed));
  const groups = villagePlacementSaveKeys(seed, { includePack3: Object.hasOwn(image, 'pack3') });
  for (const [owner, keys] of Object.entries(groups)) keys.forEach((key, index) => {
    if (image[owner][index] !== null) storage.setItem(key, image[owner][index]);
  });
  return storage;
}

export async function openVillageDraft(world, priorSave, options) {
  const { seed, generationProfile: { generator } } = world.base;
  const raw = memoryStorage(), storage = mountainV8Storage(raw);
  let staged;
  if (priorSave) {
    storageForVillageImage(seed, priorSave, storage);
    const opened = openM2World(storage, planM2WorldChoice(String(seed)));
    assert.equal(opened.source, 'primary');
    staged = opened.world;
  } else {
    const factory = { databases: async () => [], open: () => assert.fail('Unexpected database access') };
    const disposable = await createMountainV8IsolatedWorld(String(seed), { confirmed: true, generator, storage: raw, factory });
    staged = disposable.world;
  }
  assert.deepEqual(staged.save(), world.save());
  assert.deepEqual(staged.pack2Snapshot(), world.pack2Snapshot());
  const layers = mountConstruction(staged, storage, options);
  const before = readVillagePlacementSave(storage, seed,
    { includePack3: Boolean(layers.pack3) || (priorSave && Object.hasOwn(priorSave, 'pack3')) });
  const prior = priorSave && constructionRows(staged, layers);
  return { raw, storage, staged, layers, before, prior };
}

async function stageVillagePlots(world, plots, priorSave) {
  const includePack3 = plots.some(plotUsesPack3) || (priorSave && Object.hasOwn(priorSave, 'pack3'));
  const prepared = await openVillageDraft(world, priorSave, { includePack3 });
  const positioned = plots.map(plot => ({ ...plot, ...housePositions(plot.overlay, plot.plan) }));
  placePositionedHouses(prepared.staged, prepared.layers, positioned);
  return { ...prepared, positioned };
}

const stageVillagePlot = ({ world, overlay, plan }) => stageVillagePlots(world, [{ overlay, plan }]);

function reopenVillage(world, { storage, staged, layers }) {
  const { seed } = staged;
  const saved = saveM2World(storage, staged);
  assert.equal(saved.ok, true, saved.reason);

  const reopened = openM2World(storage, planM2WorldChoice(String(seed)));
  assert.equal(reopened.recovered, false);
  assert.equal(reopened.source, 'primary');
  assert.deepEqual(reopened.base.generationProfile, world.base.generationProfile);
  const loaded = reopened.world;
  const reloaded = mountConstruction(loaded, storage, { includePack3: Boolean(layers.pack3) });
  // Pack 5 prefers its journal even when a successful save wrote identical primary bytes.
  assert.equal(reloaded.pack5.load.source, 'journal');
  assert.equal(storage.getItem(pack5SidecarKey(seed)), JSON.stringify(reloaded.pack5.snapshot()));
  assert.deepEqual(loaded.save(), staged.save());
  assert.deepEqual(loaded.pack2Snapshot(), staged.pack2Snapshot());
  assert.deepEqual(reloaded.manual14.snapshot(), layers.manual14.snapshot());
  assert.deepEqual(reloaded.pack5.snapshot(), layers.pack5.snapshot());
  if (layers.pack3) assert.equal(reloaded.pack3.runtime.serialize(), layers.pack3.runtime.serialize());
  return { loaded, reloaded };
}

function walkHouse(loaded, { overlay, plan, approach, at, playerAt }, doorCrossing) {
  const doorsByCell = new Map(overlay.doors.map(door => [door.portalAt.join(','), door]));
  function center(door) {
    const [left, feet, front, right, , back] = doorCrossing(door);
    return playerAt([(left + right) / 2, feet, (front + back) / 2]);
  }
  for (const cell of overlay.original.walkable) {
    const door = doorsByCell.get(cell.join(','));
    const [a, b, c] = cell;
    const position = door ? center(door) : playerAt([a + .5, b, c + .5]);
    assert.equal(collides(loaded, ...position), false, 'Blocked source walk cell ' + cell);
  }
  const exterior = overlay.doors.find(door => door.from === 'outside');
  const { at: entrance, facing } = plan.entrances[0];
  const cross = facing === 'east' || facing === 'west' ? 2 : 0;
  if (!exterior) {
    const opening = overlay.original.portals.find(portal => portal.from === 'outside' && portal.passable);
    assert.ok(opening, 'Expected an original open exterior portal');
    assert.deepEqual(at(opening.at), entrance);
    assert.ok(!overlay.original.placements.some(cell => cell.role === 'door' &&
      cell.mount?.[0] === opening.at[0] && cell.mount[1] === opening.at[2]), 'Expected the original exterior door');
  }
  const walking = walkExterior(loaded, approach, entrance, exterior ? center(exterior)[cross] : entrance[cross] + .5);
  for (const door of overlay.doors) {
    const cells = door.cells.map(at);
    for (const position of cells) {
      const state = loaded.getPack2State(...position);
      assert.equal(state.open, true);
      assert.equal(loaded.updatePack2State(...position, { ...state, open: false }), true);
    }
    assert.equal(collides(loaded, ...center(door)), true);
    for (const position of cells) {
      assert.equal(loaded.updatePack2State(...position, { ...loaded.getPack2State(...position), open: true }), true);
    }
    assert.equal(collides(loaded, ...center(door)), false);
  }
  return { walkableCellsChecked: overlay.original.walkable.length,
    doorPairsChecked: overlay.doors.length, exteriorWalk: walking };
}

export function verifyOpenHearthAccess(world, blueprint, placement, exterior) {
  assert.ok(!blueprint.placements.some(cell => cell.role === 'door'), 'Expected open authored portals');
  const opening = blueprint.portals.find(portal => portal.from === 'outside' && portal.passable);
  assert.ok(opening);
  const entrance = { facing: ['north', 'east', 'south', 'west'][placement.turns] };
  const plan = { ...placement, entrances: [entrance] };
  const overlay = { original: blueprint, doors: [] };
  const positions = housePositions(overlay, plan);
  entrance.at = positions.at(opening.at);
  const approach = [exterior.map(Math.floor)];
  const result = walkHouse(world, { overlay, plan, approach, ...positions });
  assert.deepEqual(result.exteriorWalk.from, exterior);
  return result;
}

function replaySnapshot(loaded, reloaded, staged) {
  const snapshots = { base: loaded.save(), pack2: loaded.pack2Snapshot(),
    manual14: reloaded.manual14.snapshot(), pack5: reloaded.pack5.snapshot(),
    ...(reloaded.pack3 ? { pack3: reloaded.pack3.runtime.serialize() } : {}) };
  assert.deepEqual(snapshots.pack2, staged.pack2Snapshot());
  return {
    schema: snapshots.base.schema, baseEdits: snapshots.base.edits.length,
    pack2Cells: snapshots.pack2.cells.length, manual14Cells: snapshots.manual14.entries.length,
    pack5Instances: snapshots.pack5.entries.length, pack5ReplaySource: reloaded.pack5.load.source,
    ...(reloaded.pack3 ? { pack3Cells: reloaded.pack3.runtime.size() } : {}),
    snapshotSha256: sha256(snapshots),
  };
}

/** Native terrain and sidecar replay in a disposable store. */
export async function replayVillagePlot({ world, overlay, plan, approach, approachFill, doorCrossing, site, capture,
  measureUpper = false, priorSave, placementPreflight }) {
  const prepared = await stageVillagePlots(world, [{ overlay, plan, approach, approachFill }], priorSave);
  const { loaded, reloaded } = reopenVillage(world, prepared);
  if (prepared.prior) assertConstructionRetained(prepared.prior, constructionRows(loaded, reloaded));
  const walking = walkHouse(loaded, prepared.positioned[0], doorCrossing);
  const ownedSave = { includePack3: Boolean(reloaded.pack3) };
  if (capture || placementPreflight) {
    const scope = { site: site.id, seed: world.seed, generator: world.base.generationProfile.generator };
    const staged = readVillagePlacementSave(prepared.storage, world.seed, ownedSave);
    const record = encodeVillagePlacementStage({ ...scope, plans: [plan], before: prepared.before, staged });
    if (placementPreflight) {
      const { storage, options } = startVillagePlacementFixture(memoryStorage(), scope, prepared);
      const confirmed = await withVillagePlacementOwner(options, async owner => {
        assert.ok(placementPreflight.recheck().ok);
        assert.equal((await owner.prepare(record)).state, 'prior');
        return owner.apply(writes => {
          const actual = saveNativeVillage(writes, world.seed, prepared.positioned);
          assert.ok(actual.ok, actual.reason);
        });
      });
      assert.equal(confirmed.state, 'staged');
      assert.deepEqual(readVillagePlacementSave(storage, world.seed, ownedSave), staged);
    }
    capture?.(record);
  }
  const { snapshotSha256, ...snapshot } = replaySnapshot(loaded, reloaded, prepared.staged);
  const upper = measureUpper ?
    upperConstruction(loaded, overlay.staticPlacements.map(row => prepared.positioned[0].at(row.at))) : {};
  return { ...snapshot, ...walking, ...upper, snapshotSha256,
    ...(placementPreflight ? { exactLeasedWrite: true } : {}) };
}

export async function replayVillageOasis({ world, overlay, plan, approach, doorCrossing, route, oasis, fishingSource }) {
  assert.deepEqual(route[0], approach.at(-1));
  const prepared = await stageVillagePlots(world, [{ overlay, plan, approach }]);
  const { loaded, reloaded } = reopenVillage(world, prepared);
  const snapshot = replaySnapshot(loaded, reloaded, prepared.staged);
  const waterWalk = replayOasisWalk(loaded, route, oasis, fishingSource ? world : null);
  const house = walkHouse(loaded, prepared.positioned[0], doorCrossing);
  assert.deepEqual(replaySnapshot(loaded, reloaded, prepared.staged), snapshot);
  return { snapshot, house, ...waterWalk };
}

function replayOasisWalk(world, route, oasis, original = null, observeFishing = Boolean(original)) {
  const waterCells = oasis.water.map(({ at }) => at);
  assert.deepEqual(readNaturalOasisWater(world, waterCells), oasis.water);
  const positions = route.map(([x, feet, z]) => ({ x, feet, z }));
  let groundPose;
  const controller = observeFishing ? { collides, stepPlayer(world, player, input, dt) {
    stepPlayer(world, player, input, dt);
    groundPose = { ...player };
  } } : undefined;
  const forward = traverseRetainedDescent(world, positions, controller);
  const reverse = traverseRetainedDescent(world, positions.toReversed());
  assert.ok(forward.ok && reverse.ok);
  assert.equal(forward.reached, route.length);
  assert.equal(reverse.reached, route.length);
  const result = { forward, reverse, waterSha256: sha256(oasis.water) };
  const shore = route.at(-1);
  if (observeFishing) result.fishingSource = inspectOasisShore(world, shore, groundPose, waterCells);
  if (original) {
    const expected = { base: original.save(), pack2: original.pack2Snapshot() };
    assert.equal(original.pack2Cells.size, 0);
    const fresh = inspectOasisShore(original, shore, groundPose, waterCells);
    assert.deepEqual(fresh.source, result.fishingSource.source);
    assert.notDeepEqual(fresh.stockRayTarget, fresh.source.cell);
    assert.deepEqual({ base: original.save(), pack2: original.pack2Snapshot() }, expected);
    result.unbuiltFishingSource = fresh;
  }
  return result;
}

function inspectOasisShore(world, shore, arrival, waterCells) {
  const eye = [arrival.x, arrival.feet + 1.55, arrival.z];
  const profile = world.base.generationProfile.generator, worldId = 'civ:oasis:' + world.seed;
  const generation = 'native-village-oasis', sourceRevision = 0;
  let active = world, pose = arrival, resident = true;
  const open = () => openOasisShoreAccess({ getWorld: () => active, readPlayer: () => pose, shore,
    readAuthority: cell => ({ world: worldId, profile, generation, revision: sourceRevision, cell, worldRef: world,
      resident, allowed: true, protected: settlementCellProtected(world, ...cell) }) });
  const observe = open();
  const request = { world: worldId, profile, expectedRevision: sourceRevision };
  request.cell = waterCells.find(cell => {
    const [dx, dy, dz] = cell.map((point, index) => point + .5 - eye[index]);
    pose = { ...arrival, yaw: Math.atan2(dx, dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
    return observe({ ...request, cell }).eligible;
  });
  assert.ok(request.cell, 'Original controller must reach a shore with a clear water ray');
  const aimed = pose;
  const direction = request.cell.map((point, index) => point + .5 - eye[index]);
  const stockRayTarget = raycast(world, eye, direction, 6)?.hit ?? null;
  const accepted = observe(request);
  assert.equal(accepted.eligible, true, JSON.stringify({ accepted, shore, eye, cell: request.cell }));
  assert.equal(accepted.units, 8);
  assert.deepEqual(observe({ ...request, source: accepted.source }), accepted);
  assert.equal(observe({ ...request, expectedRevision: 1 }).reason, 'stale-source');
  resident = false;
  assert.equal(observe(request).reason, 'unloaded');
  resident = true;
  pose = { ...aimed, onGround: false };
  assert.equal(observe(request).eligible, false);
  pose = { ...aimed, yaw: aimed.yaw + Math.PI };
  assert.equal(observe(request).eligible, false);
  pose = aimed;
  active = null;
  assert.equal(observe(request).eligible, false);
  active = world;
  const edit = [shore[0], shore[1] + 4, shore[2]], prior = world.get(...edit);
  assert.equal(prior, BLOCK.AIR);
  assert.equal(world.set(...edit, BLOCK.STONE), true);
  assert.equal(world.set(...edit, prior), true);
  assert.equal(observe(request).eligible, false);
  const distance = Math.hypot(...direction);
  const occluder = eye.map((point, index) => Math.floor(point + (1.25 / distance) * direction[index]));
  assert.equal(world.get(...occluder), BLOCK.AIR);
  assert.equal(world.set(...occluder, BLOCK.STONE), true);
  assert.equal(open()(request).eligible, false);
  assert.equal(world.set(...occluder, BLOCK.AIR), true);
  assert.deepEqual(open()(request), accepted);
  return { shore, nativeArrival: [arrival.x, arrival.feet, arrival.z], stockRayTarget, source: accepted,
    occluder, unloadedAirborneTurnedWorldSwapAndRevertedEditRefused: true };
}

export async function inspectSavedVillageStage(record, inspect) {
  const scope = villagePlacementStageScope(record);
  const { stage } = openVillagePlacementStage(record, scope);
  assert.ok(stage, 'Invalid settlement stage');
  return inspectVillageImage(stage, inspect);
}

export function inspectSavedVillage(extensionFixture, inspect) {
  const scope = villagePlacementStageScope(extensionFixture.record);
  const { stage } = openVillagePlacementStage(extensionFixture.record, scope);
  assert.ok(stage?.extension, 'Invalid settlement extension');
  return inspectVillageImage(stage, inspect);
}

function inspectVillageImage(stage, inspect) {
  const { seed, staged } = stage;
  const storage = storageForVillageImage(seed, staged);
  const { world } = openM2World(storage, planM2WorldChoice(String(seed)));
  mountConstruction(world, storage);
  const result = inspect(world, staged);
  function verify(value) {
    assert.deepEqual(readVillagePlacementSave(storage, seed, { includePack3: Object.hasOwn(staged, 'pack3') }), staged);
    return value;
  }
  return result instanceof Promise ? result.then(verify) : verify(result);
}

export function auditSavedTradeMaterials(extensionFixture) {
  return inspectSavedVillage(extensionFixture, world => extensionFixture.builds.map(({ blueprint, candidate }) => {
    const { plan, approachFill } = candidate;
    const orient = tradePlacementTransform(blueprint, plan);
    const authoredDoors = blueprint.openings.filter(opening => opening.type === 'entrance')
      .flatMap(({ x, y, z }) => [[x, y, z], [x, y + 1, z]]);
    const doorKeys = new Set(authoredDoors.map(at => at.join(',')));
    const native = new Map(blueprint.nativeMaterialOverrides.map(({ at, asset }) => [at.join(','), asset]));
    const checked = { nativeVoxels: 0, pack2Voxels: 0, pack4Voxels: 0, pack5Instances: 0, doorPanels: 0, supportCells: 0 };
    for (const { x, y, z, material, orientation = 0, physicalVariant: variant } of blueprint.voxels) {
      const local = [x, y, z], key = local.join(','), at = orient(local);
      if (doorKeys.has(key)) continue;
      const override = native.get(key);
      if (override) {
        const id = { 'live:stone': BLOCK.STONE, 'live:wood': BLOCK.WOOD }[override];
        assert.ok(id, 'Unknown original native material ' + override);
        assert.equal(world.get(...at), id, key);
        checked.nativeVoxels++;
        continue;
      }
      const expected = resolveManualFivePackAsset(material, {
        orientation: material === 'pack2:013' ? 0 : (orientation + plan.turns) % 4,
        variant,
      });
      if (expected.sourcePack === 2) {
        const current = world.getPack2State(...at);
        assert.equal(current?.id, expected.numericId, key);
        assert.equal(current.rotation, expected.orientation, key);
        checked.pack2Voxels++;
      } else if (expected.sourcePack === 4) {
        const current = world.manual14Layer.get(at);
        assert.deepEqual([current?.asset, current?.numericId, current?.orientation],
          [material, expected.numericId, expected.orientation], key);
        checked.pack4Voxels++;
      } else {
        assert.equal(expected.sourcePack, 5, key);
        const current = world.pack5Layer.cell(at);
        assert.deepEqual([current?.symbolicId, current?.rotation, current?.variant, current?.anchor],
          [material, expected.orientation, expected.variant, at], key);
        checked.pack5Instances++;
      }
    }
    const expectedDoor = resolveManualFivePackAsset('pack2:020',
      { orientation: plan.turns, state: { rotation: plan.turns, open: true } });
    for (const local of authoredDoors) {
      const cell = world.getPack2State(...orient(local));
      assert.deepEqual([cell?.id, cell?.rotation, cell?.open], [expectedDoor.numericId, plan.turns, true]);
      checked.doorPanels++;
    }
    for (const { x, z, fromY, toYExclusive } of [...plan.foundation, ...approachFill]) {
      for (let y = fromY; y < toYExclusive; y++) {
        assert.equal(world.get(x, y, z), BLOCK.STONE);
        checked.supportCells++;
      }
    }
    return { id: plan.canonicalId, sourceVersion: plan.sourceVersion, checked };
  }));
}

export function surveySavedVillageOases(extensionFixture, point) {
  return inspectSavedVillage(extensionFixture, world => surveyVillageOases(world, point));
}

export function replaySavedVillageFishingShore(extensionFixture, route, center) {
  return inspectSavedVillage(extensionFixture, world => {
    const { oases } = surveyVillageOases(world, route.at(-1));
    const oasis = oases.find(candidate => JSON.stringify(candidate.center) === JSON.stringify(center));
    assert.ok(oasis, 'Expected the original local oasis');
    const before = { base: world.save(), pack2: world.pack2Snapshot() };
    const walk = replayOasisWalk(world, route, oasis, null, true);
    assert.deepEqual(readNaturalOasisWater(world, oasis.water.map(({ at }) => at)), oasis.water);
    assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, before);
    return { center, retainedWater: oasis.water.length, route, ...walk };
  });
}

export async function replaySurveyedOasisAccess({ placement, paved }, { site, plots, oasisAccess }, originalFishableCell) {
  const { oasis, routes } = await inspectSavedVillageStage(placement, world => {
    const { oases } = surveyVillageOases(world, site.center);
    const oasis = oases.find(candidate => candidate.water.some(({ at }) =>
      at.every((coordinate, axis) => coordinate === originalFishableCell[axis])));
    assert.ok(oasis, 'The original natural oasis must remain intact');
    const reservations = plots.map(({ candidate }) => hearthPlotReservation(candidate));
    const reserved = (x, z) => reservations.some(check => check(x, z));
    const [cx, , cz] = oasis.center;
    const distance = ([x, , z]) => Math.abs(x - cx) + Math.abs(z - cz);
    const starts = plots.map(({ candidate }) => candidate.approaches[0].at(-1));
    starts.sort((a, b) => distance(a) - distance(b));
    const routes = starts.map(start => findVillageOasisWalk(world, site, start, oasis, reserved)?.route).filter(Boolean);
    return { oasis, routes };
  });
  const scope = villagePlacementStageScope(placement);
  const cells = paved ? openVillagePlacementStage(paved, scope).stage.road : [];
  const paving = new Set(cells.map(cell => cell.at.join(',')));
  return inspectSavedVillageStage(paved ?? placement, world => {
    let retainedSurveyRoute;
    if (oasisAccess) {
      assert.deepEqual(oasisAccess.center, oasis.center);
      assert.ok(oasisAccess.route.every(([x, feet, z]) => !paving.has([x, feet - 1, z].join(','))));
      const positions = oasisAccess.route.map(([x, feet, z]) => ({ x, feet, z }));
      const forward = traverseRetainedDescent(world, positions), reverse = traverseRetainedDescent(world, positions.toReversed());
      assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
      retainedSurveyRoute = { length: positions.length, forward, reverse };
    }
    for (const natural of routes) {
      const route = natural.map(([x, feet, z]) => {
        if (!paving.has([x, feet - 1, z].join(','))) return [x, feet, z];
        return [x, pavedRoadPosition(world, x, feet, z).feet, z];
      });
      const points = route.map(([x, feet, z]) => ({ x, feet, z }));
      if (!traverseRetainedDescent(world, points).ok || !traverseRetainedDescent(world, points.toReversed()).ok) continue;
      return { center: oasis.center, waterSources: oasis.water.length, route,
        ...(retainedSurveyRoute ? { retainedSurveyRoute } : {}),
        ...replayOasisWalk(world, route, oasis, null, true) };
    }
    assert.fail('No native walk from the village to the original oasis');
  });
}

/** Stage and reopen the catalog plan through the existing native material owners. */
export async function replaySurveyedSettlement({ world, survey, catalog, buildHearthsDoorSuccessor,
  hearthsDoorCrossing, traceTradeNavigation, expectedTradePositions, capture, nativeWriter, captureRoad, retainNaturalApproaches, measureUpper,
  priorSave, isReserved = () => false }) {
  assert.ok(survey.ok && ['village', 'town', 'city'].includes(survey.site.classification) && survey.isCurrent());
  const { site } = survey;
  const positioned = [];
  for (const { candidate } of survey.plots) {
    const { plan, approaches, approachFill } = candidate;
    const blueprint = await catalog.loadBlueprint(plan.canonicalId, { settlement: site.classification, version: plan.sourceVersion });
    assert.ok(survey.isCurrent(), 'Source changed while loading settlement geometry');
    assert.ok(blueprint, 'The original catalog did not admit this blueprint');
    let place;
    if (Array.isArray(blueprint.placements) && Array.isArray(blueprint.walkable) ||
        blueprint.schema === 'mythwrought.building-pool.roadmap-4b.v1') {
      const overlay = buildHearthsDoorSuccessor(blueprint);
      place = { plan, overlay, approach: approaches[0], approachFill, ...housePositions(overlay, plan) };
    } else {
      const orient = tradePlacementTransform(blueprint, plan);
      place = { blueprint, plan, approaches, orient, candidate };
    }
    positioned.push(place);
  }
  const includePack3 = positioned.some(place => place.overlay && plotUsesPack3(place)) || Boolean(priorSave?.pack3);
  const village = await openVillageDraft(world, priorSave, { includePack3 });
  const { storage, staged, layers, before } = village;
  const places = placeSurveyedBuildings(staged, layers, positioned);
  const { loaded, reloaded } = reopenVillage(world, village);
  if (village.prior) assertConstructionRetained(village.prior, constructionRows(loaded, reloaded));
  const nativeSnapshot = replaySnapshot(loaded, reloaded, staged);
  const buildings = places.map(place => {
    const id = place.plan.canonicalId;
    const travel = place.overlay ? walkHouse(loaded, place, hearthsDoorCrossing) :
      verifyTradeTravel(loaded, place, traceTradeNavigation, expectedTradePositions.get(id));
    return { id, ...travel };
  });
  const linkLengths = survey.links.map(link => {
    const points = link.map(([x, feet, z]) => ({ x, feet, z }));
    const forward = traverseRetainedDescent(loaded, points);
    const reverse = traverseRetainedDescent(loaded, points.toReversed());
    assert.ok(forward.ok && reverse.ok, 'Native staged settlement link');
    assert.equal(forward.reached, link.length);
    assert.equal(reverse.reached, link.length);
    return link.length;
  });
  assert.ok(survey.isCurrent(), 'Source changed during settlement replay');
  assert.deepEqual(replaySnapshot(loaded, reloaded, staged), nativeSnapshot);
  const scope = { site: site.id, seed: world.seed, generator: world.base.generationProfile.generator };
  const expected = readVillagePlacementSave(storage, world.seed, { includePack3 });
  const record = encodeVillagePlacementStage({ ...scope, plans: places.map(place => place.plan), before, staged: expected });
  const leasedWrite = nativeWriter && await verifySurveyedSettlementWrite({ survey, village, scope, record, expected, places, ...nativeWriter });
  capture?.(record);
  const paved = captureRoad && await stageSurveyedSettlementRoad({ survey, village, scope, loaded, captureRoad, retainNaturalApproaches, isReserved });
  const upper = measureUpper ? upperConstruction(loaded, places.flatMap(place => place.overlay ?
    place.overlay.staticPlacements.map(cell => place.at(cell.at)) : place.blueprint.voxels.map(({ x, y, z }) => place.orient([x, y, z])))) : {};
  return { buildings, linkLengths, snapshot: nativeSnapshot, ...upper, ...(leasedWrite ? { leasedWrite } : {}),
    ...(paved ? { paved } : {}) };
}

async function stageSurveyedSettlementRoad({ survey, village, scope, loaded, captureRoad, retainNaturalApproaches, isReserved }) {
  const { raw, storage } = village;
  const reservations = survey.plots.map(({ candidate }) => hearthPlotReservation(candidate));
  const oasisApproach = new Set(survey.oasisAccess?.route.map(([x, , z]) => x + ',' + z));
  const reserved = (x, z) => isReserved(x, z) || oasisApproach.has(x + ',' + z) || reservations.some(check => check(x, z));
  const options = { getWorld: () => loaded, storage, site: survey.site,
    plots: survey.plots.map(({ candidate }) => candidate.plan), routes: survey.links, reserved, retainNaturalApproaches };
  const { classification } = survey.site;
  const [preparePlacement, prepareRoad] = {
    village: [prepareVillageRoadPlacement, prepareVillageRoad],
    town: [prepareTownRoadPlacement, prepareTownRoad],
    city: [prepareCityRoadPlacement, prepareCityRoad],
  }[classification];
  const plan = preparePlacement(options);
  if (!plan.ok) {
    return { state: plan.state, individualRoutes: survey.links.map(route =>
      Boolean(prepareRoad(loaded, { site: survey.site, route, reserved }))) };
  }
  const { record } = plan;
  const { stage } = openVillagePlacementStage(record, scope);
  const result = await plan.place({ record, storage: raw, isolated: true,
    verifyWriteAuthority: identity => identity.seed === scope.seed && identity.generator === scope.generator });
  assert.equal(result.state, 'staged');
  assert.deepEqual(readVillagePlacementSave(storage, scope.seed, { includePack3: Object.hasOwn(stage.staged, 'pack3') }), stage.staged);

  const { world } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
  mountConstruction(world, storage);
  const paving = new Set(stage.road.map(cell => cell.at.join(',')));
  const linkLengths = survey.links.map(link => {
    const points = link.map(([x, feet, z]) => paving.has([x, feet - 1, z].join(',')) ?
      pavedRoadPosition(world, x, feet, z) : { x, feet, z });
    const forward = traverseRetainedDescent(world, points);
    const reverse = traverseRetainedDescent(world, points.toReversed());
    assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
    return link.length;
  });
  const interior = survey.links.flatMap(route => route.slice(1, -1));
  const positionKey = ([x, feet, z]) => [x, feet - 1, z].join(',');
  const uniqueInterior = new Set(interior.map(positionKey));
  const retainedApproaches = new Map();
  if (retainNaturalApproaches) {
    for (const link of survey.links) for (const [index, from] of link.entries()) {
      if (index === 0 || index === link.length - 1 || paving.has(positionKey(from))) continue;
      const to = [link[index - 1], link[index + 1]].find(point => point[1] > from[1] && !paving.has(positionKey(point)));
      if (!to) continue;
      const [x, feet, z] = from, at = [x, feet - 1, z];
      const id = world.get(...at);
      assert.equal(id, loaded.get(...at));
      retainedApproaches.set(positionKey(from), { at, id, from, to });
    }
  }
  captureRoad(record);
  return { state: 'staged', pavingCells: paving.size, linkLengths, stageBytes: Buffer.byteLength(record),
    mergedPavingCells: interior.length - uniqueInterior.size,
    ...(retainNaturalApproaches ? { retainedApproaches: [...retainedApproaches.values()] } : {}),
    sample: { from: survey.links[0][2], to: survey.links[0][3] },
    stageSha256: createHash('sha256').update(record).digest('hex') };
}

function placeSurveyedBuildings(world, layers, places) {
  const combined = places.some(place => place.overlay && plotUsesPack3(place));
  if (combined) placeHouses(world, layers, places.filter(place => place.overlay));
  return places.map(place => {
    if (!place.overlay)
      return { ...place, ...placeVillageTrade(world, layers, place.blueprint, place.candidate, place.orient) };
    if (!combined) placeHouse(world, layers, place.overlay, place.plan, place.at, place.approachFill);
    return place;
  });
}

async function verifySurveyedSettlementWrite({ survey, village, scope, record, expected, places, withdrawEligibility }) {
  const { storage, options } = startVillagePlacementFixture(memoryStorage(), scope, village);
  const ownedSave = { includePack3: Object.hasOwn(expected, 'pack3') };
  const before = readVillagePlacementSave(storage, scope.seed, ownedSave);
  const revoked = survey.preparePlacement();
  assert.ok(revoked.ok, JSON.stringify(revoked));
  const restoreEligibility = withdrawEligibility();
  try {
    const declined = await revoked.place({ ...options, record, writeNative() { assert.fail('Ineligible settlement wrote'); } });
    assert.deepEqual(declined, { ok: false, state: 'catalog-ineligible' });
    assert.deepEqual(readVillagePlacementSave(storage, scope.seed, ownedSave), before);
    assert.equal(storage.getItem(villagePlacementWitnessKey(scope.seed)), null);
  } finally {
    restoreEligibility();
  }
  const cohort = survey.preparePlacement();
  assert.ok(cohort.ok, JSON.stringify(cohort));
  let wrote = false;
  const placed = await cohort.place({ ...options, record, writeNative(writes) {
    const { world: nativeWorld } = openM2World(writes, planM2WorldChoice(String(scope.seed)));
    const layers = mountConstruction(nativeWorld, writes, ownedSave);
    placeSurveyedBuildings(nativeWorld, layers, places);
    const saved = saveM2World(writes, nativeWorld);
    assert.ok(saved.ok, JSON.stringify(saved));
    wrote = true;
  } });
  assert.ok(wrote);
  assert.equal(placed.state, 'staged');
  assert.deepEqual(readVillagePlacementSave(storage, scope.seed, ownedSave), expected);
  return { plots: places.length, exactNativeOwnerBytes: true, changedEligibilityBeforeLeaseRefused: true };
}

export async function replayVillageCohort({ world, plots, connection, doorCrossing }) {
  const prepared = await stageVillagePlots(world, plots);
  const { loaded, reloaded } = reopenVillage(world, prepared);
  const houses = prepared.positioned.map(plot => ({ canonicalId: plot.plan.canonicalId,
    ...walkHouse(loaded, plot, doorCrossing) }));
  const route = connection.map(([x, feet, z]) => ({ x, feet, z }));
  const forward = traverseRetainedDescent(loaded, route);
  const reverse = traverseRetainedDescent(loaded, route.toReversed());
  assert.equal(forward.reached, route.length);
  assert.equal(reverse.reached, route.length);
  return { ...replaySnapshot(loaded, reloaded, prepared.staged), houses, connection: { forward, reverse } };
}

export async function replayVillageRoad({ world, plots, site, route, reserved, doorCrossing, waterAccess, service, extendService, capture, supportedCohort,
  prepareRoad = prepareVillageRoad, priorSave }) {
  const prepared = await stageVillagePlots(world, plots, priorSave);
  const { staged, storage } = prepared;
  const scope = { site: site.id, seed: world.seed, generator: world.base.generationProfile.generator };
  const plans = plots.map(plot => plot.plan);
  let cohortPlacement, beforeRoad;
  if (capture || supportedCohort) {
    reopenVillage(world, prepared);
    const expected = readVillagePlacementSave(storage, world.seed);
    const record = encodeVillagePlacementStage({ ...scope, plans, before: prepared.before, staged: expected });
    if (priorSave) beforeRoad = expected;
    if (supportedCohort) cohortPlacement = await verifySupportedTownCohort({
      world, site, prepared, expected, scope, record, ...supportedCohort,
    });
    capture?.({ placement: record, road: {
      site, connection: { route }, buildings: plots.map(({ plan, approach, approachFill }) => ({
        plan, approaches: [approach], ...(approachFill?.length ? { approachFill } : {}),
      })),
      reservedRoute: waterAccess?.route ?? [],
    } });
  }
  const before = { edits: staged.save().edits, pack2: staged.pack2Snapshot().cells };
  const roadEnds = [route[0], route.at(-1)].map(([x, feet, z]) => ({ at: [x, feet - 1, z], id: staged.get(x, feet - 1, z) }));
  const [, [reservedX, , reservedZ]] = route;
  assert.equal(prepareRoad(staged, { site, route, reserved: (x, z) =>
    reserved(x, z) || (x === reservedX && z === reservedZ) }), null);

  const plan = () => prepareRoad(staged, { site, route, reserved });
  const initial = plan();
  assert.ok(initial?.isCurrent());
  const testCell = initial.cells[0], [px, py, pz] = testCell.at;
  assert.ok(staged.set(px, py, pz, BLOCK.AIR));
  assert.equal(plan(), null);
  assert.ok(staged.set(px, py, pz, testCell.prior));
  assert.equal(initial.isCurrent(), false);
  assert.deepEqual(staged.save().edits, before.edits);

  const replacement = plan();
  assert.ok(replacement?.isCurrent());
  assert.deepEqual(replacement.cells, initial.cells);
  const { cells } = replacement;
  assert.ok(paveVillageRoad(staged, cells));

  const { loaded, reloaded } = reopenVillage(world, prepared);
  if (prepared.prior) {
    assertConstructionRetained(prepared.prior, constructionRows(loaded, reloaded));
    if (capture) capture({ paved: encodeVillagePlacementStage({ ...scope, plans, road: cells,
      before: beforeRoad, staged: readVillagePlacementSave(storage, world.seed) }) });
  }
  const roadKeys = new Set(cells.map(({ at }) => at.join(',')));
  const outsideRoad = cell => !roadKeys.has(cell.slice(0, 3).join(','));
  assert.deepEqual(loaded.save().edits.filter(outsideRoad), before.edits);
  assert.deepEqual(loaded.pack2Snapshot().cells.filter(outsideRoad), before.pack2);
  for (const { at, state } of cells) assert.deepEqual(loaded.getPack2State(...at), state);
  for (const { at, id } of roadEnds) assert.equal(loaded.get(...at), id);
  const poses = route.map(([x, feet, z], index) => {
    if (index === 0 || index === route.length - 1) return { x, feet, z };
    return pavedRoadPosition(loaded, x, feet, z);
  });
  const forward = traverseRetainedDescent(loaded, poses), reverse = traverseRetainedDescent(loaded, poses.toReversed());
  assert.equal(forward.reached, route.length);
  assert.equal(reverse.reached, route.length);
  const snapshot = replaySnapshot(loaded, reloaded, staged);
  const houses = doorCrossing ? prepared.positioned.map(plot => ({ canonicalId: plot.plan.canonicalId,
    ...walkHouse(loaded, plot, doorCrossing) })) : null;
  const oasisWalk = waterAccess ? replayOasisWalk(loaded, waterAccess.route, waterAccess.oasis) : null;
  assert.deepEqual(replaySnapshot(loaded, reloaded, staged), snapshot);
  const serviceReplay = service && replayRoadService(world, prepared, service, poses, waterAccess, capture && {
    scope, plans, capture,
  });
  const extraService = extendService?.(serviceReplay.loaded, service);
  const extension = extraService && replayRoadService(world, prepared, extraService, poses, waterAccess, capture && {
    scope, plans: [...plans, service.candidate.plan],
    capture: ({ service }) => capture({ secondService: service }),
  });
  if (extension) {
    serviceReplay.verify(extension.loaded);
    for (const plot of prepared.positioned) walkHouse(extension.loaded, plot, doorCrossing);
    for (const route of [poses, poses.toReversed()]) {
      assert.equal(traverseRetainedDescent(extension.loaded, route).reached, route.length);
    }
  }
  return { ...snapshot, paving: 'limestone-cobbled-walk',
    ...(cohortPlacement ? { cohortPlacement } : {}),
    roadCells: cells.length, roadSha256: sha256(cells), roadEnds,
    ...(houses ? { houses } : {}), ...(oasisWalk ? { waterAccess: oasisWalk } : {}),
    ...(serviceReplay ? { service: serviceReplay.report } : {}),
    ...(extension ? { extension: { ...extension.report, priorHouseRoadAndServiceRoutesRetained: true } } : {}),
    forward, reverse, originalConstructionPreserved: true, reservedAndStaleRefused: true };
}

// Use the original player-body collider to read the authored cobble height.
export async function replayTownRoadNetwork({ sourceRecord, site, plots, routes, reserved, service, capture, captureService }) {
  const scope = villagePlacementStageScope(sourceRecord);
  assert.equal(scope?.site, site.id);
  const { seed } = scope;
  const { stage: houses } = openVillagePlacementStage(sourceRecord, scope);
  const raw = memoryStorage();
  const storage = storageForVillageImage(seed, houses.staged, mountainV8Storage(raw));
  const open = () => openM2World(storage, planM2WorldChoice(String(seed))).world;
  const world = open();
  const standalone = routes.map(route => prepareTownRoad(world, { site, route, reserved }));
  assert.ok(standalone.every(plan => plan?.isCurrent()));
  const tail = routes[1].slice(Math.floor(routes[1].length / 2));
  assert.ok(prepareTownRoad(world, { site, route: tail, reserved }));
  assert.equal(prepareTownRoad(world, { site, routes: [routes[0], tail], reserved }), null);
  const prepared = prepareTownRoadPlacement({ getWorld: () => world, site, routes, reserved, plots, storage });
  assert.ok(prepared.ok, prepared.state);
  const { record } = prepared;
  const { stage } = openVillagePlacementStage(record, scope);
  const roadKeys = new Set(stage.road.map(cell => cell.at.join(',')));
  const keysFromRoutes = new Set(standalone.flatMap(path => path.cells).map(cell => cell.at.join(',')));
  assert.deepEqual(roadKeys, keysFromRoutes);
  assert.deepEqual(stage.road.slice(0, standalone[0].cells.length), standalone[0].cells);

  const result = await prepared.place({ record, storage: raw, isolated: true,
    verifyWriteAuthority: identity => identity.seed === seed && identity.generator === scope.generator && identity.isolated });
  assert.equal(result.state, 'staged');
  const loaded = open();
  const prior = readVillagePlacementSave(storage, seed);
  assert.deepEqual(prior, stage.staged);
  for (const { at, state } of stage.road) assert.deepEqual(loaded.getPack2State(...at), state);
  const walks = routes.map(route => {
    const positions = route.map(([x, feet, z]) => roadKeys.has([x, feet - 1, z].join(',')) ?
      pavedRoadPosition(loaded, x, feet, z) : { x, feet, z });
    const forward = traverseRetainedDescent(loaded, positions);
    const reverse = traverseRetainedDescent(loaded, positions.toReversed());
    assert.equal(forward.reached, route.length, JSON.stringify(forward));
    assert.equal(reverse.reached, route.length, JSON.stringify(reverse));
    return { length: route.length, from: positions[0], to: positions.at(-1), forward, reverse };
  });
  assert.deepEqual(readVillagePlacementSave(storage, seed), prior);
  assert.deepEqual(stage.before, houses.staged);
  assert.deepEqual(stage.staged.manual14, houses.staged.manual14);
  assert.deepEqual(stage.staged.pack5, houses.staged.pack5);
  capture?.(record);
  const mainRoad = routes[0].map(([x, feet, z]) => roadKeys.has([x, feet - 1, z].join(',')) ?
    pavedRoadPosition(loaded, x, feet, z) : { x, feet, z });
  const serviceReplay = replayRoadService(world, { storage, staged: loaded, layers: mountConstruction(loaded, storage) },
    service, mainRoad, null, { scope, plans: plots, capture: captureService }, roadKeys);
  return { roadCells: roadKeys.size, sharedPavingCells: standalone.reduce((count, path) => count + path.cells.length, 0) - roadKeys.size,
    stageSha256: createHash('sha256').update(record).digest('hex'), walks, disconnectedRouteRefused: true,
    service: serviceReplay.report };
}

export async function replaySettlementRoad({ sourceRecord, expectedSourceSha256, predecessorExtension,
  site, plots, route, reserved, doorCrossing, captureStage }) {
  assert.ok(['city', 'town', 'village'].includes(site.classification));
  const village = site.classification === 'village';
  const prepareRoad = village ? prepareVillageRoadPlacement :
    site.classification === 'city' ? prepareCityRoadPlacement : prepareTownRoadPlacement;
  assert.equal(createHash('sha256').update(sourceRecord).digest('hex'), expectedSourceSha256);
  const scope = villagePlacementStageScope(sourceRecord);
  assert.equal(scope.site, site.id);
  const { seed } = scope;
  const { stage: previous } = openVillagePlacementStage(sourceRecord, scope);
  const includePack3 = Object.hasOwn(previous.staged, 'pack3');
  assert.equal(previous.extension, predecessorExtension);
  const plans = plots.map(({ plan }) => plan);
  assert.deepEqual(previous.plots, plans.map(({ canonicalId, sourceVersion, origin, turns }) =>
    ({ canonicalId, sourceVersion, origin, turns })));
  const raw = memoryStorage();
  const isolated = storageForVillageImage(seed, previous.staged, mountainV8Storage(raw));
  const readWorld = () => openM2World(isolated, planM2WorldChoice(String(seed))).world;
  const world = readWorld();
  const priorConstruction = constructionRows(world, mountConstruction(world, isolated));
  const options = { getWorld: () => world, storage: isolated, site, reserved, plots: plans,
    ...(village ? { routes: [route], retainNaturalApproaches: true } : { route }) };
  const [blockedX, , blockedZ] = route[1];
  assert.deepEqual(prepareRoad({ ...options,
    reserved: (x, z) => reserved(x, z) || x === blockedX && z === blockedZ }), { ok: false, state: 'road-preflight' });
  const prepared = prepareRoad(options);
  assert.ok(prepared.ok, prepared.state);
  const { record } = prepared;
  if (includePack3) {
    const roofKey = pack3OverlayKey(seed);
    const verifiedRoof = isolated.getItem(roofKey);
    isolated.removeItem(roofKey);
    try {
      assert.deepEqual(prepareRoad(options), { ok: false, state: 'unsaved-source' });
      assert.equal((await prepared.place({ record, storage: raw, isolated: true,
        verifyWriteAuthority: identity => identity.seed === seed && identity.isolated })).state, 'unknown-bytes');
    } finally {
      isolated.setItem(roofKey, verifiedRoof);
    }
  }
  const primary = worldSlotKey(seed);
  const interrupted = await prepared.place({ record, storage: { ...raw, setItem(key, value) {
    if (key === V8_STORAGE_PREFIX + primary) throw Error('Injected road primary interruption');
    raw.setItem(key, value);
  } }, isolated: true, verifyWriteAuthority: identity => identity.seed === seed && identity.isolated });
  assert.equal(interrupted.state, 'journal-recoverable');
  assert.deepEqual(repairVillagePlacementStage(isolated, record, scope, () => true),
    { ok: true, state: 'staged', repaired: true });
  const { stage } = openVillagePlacementStage(record, scope);
  assert.deepEqual(readVillagePlacementSave(isolated, seed, { includePack3 }), stage.staged);
  assert.deepEqual(stage.before, previous.staged);
  const loaded = readWorld(), reloaded = mountConstruction(loaded, isolated);
  const roadKeys = new Set(stage.road.map(({ at }) => at.join(',')));
  const outsideRoad = cell => !roadKeys.has(cell.slice(0, 3).join(','));
  const current = constructionRows(loaded, reloaded);
  assert.deepEqual({ ...current, base: current.base.filter(outsideRoad), pack2: current.pack2.filter(outsideRoad) },
    priorConstruction);
  for (const { at, state } of stage.road) assert.deepEqual(loaded.getPack2State(...at), state);
  const access = route.map(([x, feet, z]) => roadKeys.has([x, feet - 1, z].join(',')) ?
    pavedRoadPosition(loaded, x, feet, z) : { x, feet, z });
  const forward = traverseRetainedDescent(loaded, access), reverse = traverseRetainedDescent(loaded, access.toReversed());
  assert.ok(forward.ok && reverse.ok);
  const houses = plots.map(plot => walkHouse(loaded, { ...plot, ...housePositions(plot.overlay, plot.plan) }, doorCrossing));
  captureStage?.(record);
  return { paving: 'limestone-cobbled-walk', roadCells: stage.road.length, firstCell: stage.road[0].at,
    stage: { bytes: Buffer.byteLength(record), sha256: createHash('sha256').update(record).digest('hex'),
      format: JSON.parse(record).version, exactJournalRepair: true },
    forward, reverse, houses, constructionOutsideStreetPreserved: true,
    ...(includePack3 ? { missingRoofRefusedBeforeAndWithinLease: true } : {}),
    witness: { site, connection: { route }, buildings: plots.map(({ plan: { canonicalId, sourceVersion, origin, turns, bounds }, approach }) => ({
      plan: { canonicalId, sourceVersion, origin, turns, bounds }, approaches: [approach],
    })) } };
}

function replayRoadService(world, prepared, service, roadPoses, waterAccess, stage, pavedLinks) {
  const { staged, layers, storage } = prepared;
  const { blueprint, candidate, prepare, connections, traceTradeNavigation, expectedNavigation } = service;
  const prior = constructionRows(staged, layers);
  const before = stage && readVillagePlacementSave(storage, staged.seed);
  const preflight = prepare(() => staged);
  assert.equal(preflight.ok, true, preflight.reason);
  assert.equal(preflight.recheck().ok, true);
  const { plan, approaches } = candidate, orient = tradePlacementTransform(blueprint, plan);
  const { doors, doorCells } = placeVillageTrade(staged, layers, blueprint, candidate, orient);
  const { loaded, reloaded } = reopenVillage(world, prepared);
  if (stage) {
    const target = blueprint.routeTargets.find(row => row.name === 'North public counter');
    const point = target && orient([target.x, target.y, target.z]);
    stage.capture({ service: { blueprint, candidate, ...(point ? { point } : {}), record: encodeVillagePlacementStage({
      ...stage.scope, plans: [...stage.plans, plan], service: plan.canonicalId, before,
      staged: readVillagePlacementSave(storage, staged.seed),
    }) } });
  }
  assertConstructionRetained(prior, constructionRows(loaded, reloaded));
  function verify(targetWorld) {
    const travel = verifyTradeTravel(targetWorld, { blueprint, plan, approaches, orient, doors, doorCells }, traceTradeNavigation,
      expectedNavigation);
    const [firstLink, ...otherLinks] = connections.map(({ route: connection, roadIndex }) => {
      const route = connection.map(([x, feet, z]) => pavedLinks?.has([x, feet - 1, z].join(',')) ?
        pavedRoadPosition(targetWorld, x, feet, z) : { x, feet, z });
      const linkedAt = roadIndex < 0 ? route[0] : roadPoses[roadIndex];
      route[0] = linkedAt;
      const forward = traverseRetainedDescent(targetWorld, route), reverse = traverseRetainedDescent(targetWorld, route.toReversed());
      assert.equal(forward.reached, route.length, JSON.stringify(forward));
      assert.equal(reverse.reached, route.length, JSON.stringify(reverse));
      return { connection, linkedAt, forward, reverse };
    });
    return { ...firstLink, ...(otherLinks.length ? { otherLinks } : {}), ...travel };
  }

  const travel = verify(loaded);
  const water = waterAccess && replayOasisWalk(loaded, waterAccess.route, waterAccess.oasis, null, true);
  const upper = upperConstruction(loaded, [...blueprint.voxels.map(({ x, y, z }) => orient([x, y, z])), ...doorCells]);
  return { loaded, verify, report: { canonicalId: plan.canonicalId, sourceVersion: plan.sourceVersion, origin: plan.origin, turns: plan.turns,
    foundationCells: plan.foundationCells, approaches, ...travel,
    ...upper, ...(water ? { water } : {}), priorConstructionRetained: true, snapshot: replaySnapshot(loaded, reloaded, staged) } };
}

export function replayVillageService({ blueprint, contract, candidate, site, connection, houseReserved, reserved, planBuildingPlacement,
  traceTradeNavigation, serviceLink, priorPlans, captureStage }) {
  const fixture = mountainV8Storage(localStorage), seed = Number(fixture.getItem(SELECTED_SEED_KEY));
  const witness = fixture.getItem(villagePlacementWitnessKey(seed));
  assert.equal(createHash('sha256').update(witness).digest('hex'), '908309b5819f61b7d0aaaab855972b45b5850728de2471131a75e95cbe633ba1');
  const { staged: original } = JSON.parse(JSON.parse(witness).raw);
  const storage = storageForVillageImage(seed, original);
  const { world: staged } = openM2World(storage, planM2WorldChoice(String(seed)));
  const layers = mountConstruction(staged, storage);
  const road = prepareVillageRoad(staged, { site, route: connection.route, reserved: houseReserved });
  assert.ok(road?.isCurrent());
  assert.equal(road.cells.length, 66);
  assert.ok(paveVillageRoad(staged, road.cells));
  assert.equal(saveM2World(storage, staged).ok, true);
  const before = captureStage ? readVillagePlacementSave(storage, seed) : null;
  const prior = constructionRows(staged, layers);

  const preflight = prepareHearthVillagePlacement(() => staged, site, contract, planBuildingPlacement, candidate,
    { isReserved: reserved, tradeApproach: true });
  assert.ok(preflight.ok, preflight.reason);
  const { plan, approaches } = candidate;
  const orient = tradePlacementTransform(blueprint, plan);
  const { doors, doorCells } = placeVillageTrade(staged, layers, blueprint, candidate, orient);
  const { loaded, reloaded } = reopenVillage(staged, { storage, staged, layers });
  assertConstructionRetained(prior, constructionRows(loaded, reloaded));
  const { navigation, exterior } = verifyTradeTravel(loaded, { blueprint, plan, approaches, orient, doors, doorCells }, traceTradeNavigation, 355);
  assert.deepEqual(loaded.pack2Snapshot(), staged.pack2Snapshot());
  const linked = serviceLink.map(([x, feet, z]) => ({ x, feet, z }));
  const forward = traverseRetainedDescent(loaded, linked), reverse = traverseRetainedDescent(loaded, linked.toReversed());
  assert.ok(forward.ok && reverse.ok);

  const { upperSections, maximumUpperBytes } = upperConstruction(loaded, blueprint.voxels.map(({ x, y, z }) => orient([x, y, z])));
  if (captureStage) captureStage({ blueprint, candidate, record: encodeVillagePlacementStage({
    site: site.id, seed, generator: staged.base.generationProfile.generator, plans: [...priorPlans, plan],
    before, staged: readVillagePlacementSave(storage, seed), service: blueprint.id,
  }) });
  return { ...replaySnapshot(loaded, reloaded, staged), navigation, exterior, verifiedDoorPairs: doors.length,
    link: { forward, reverse }, upperSections, maximumUpperBytes, priorConstructionRetained: true };
}

function constructionRows(world, { manual14, pack5, pack3 }) {
  return { base: world.save().edits, pack2: world.pack2Snapshot().cells,
    manual14: manual14.snapshot().entries, pack5: pack5.snapshot().entries,
    ...(pack3 ? { pack3: pack3.runtime.entries().map(({ at, asset, yaw }) => ({ at, asset, yaw })) } : {}) };
}

function assertConstructionRetained(prior, after) {
  for (const [owner, rows] of Object.entries(prior)) {
    const current = new Set(after[owner].map(row => JSON.stringify(row)));
    assert.ok(rows.every(row => current.has(JSON.stringify(row))), owner + ' prior construction changed');
  }
}

function verifyTradeTravel(loaded, { blueprint, plan, approaches, orient, doors, doorCells }, traceTradeNavigation, expected) {
  const navigation = traceTradeNavigation(blueprint, point => !collides(loaded, ...orient(point, 0)));
  assert.equal(navigation.reachedPositions, expected);
  const exterior = doors.map(({ x, y, z }, i) => {
    const { at, facing } = plan.entrances[i];
    const cross = facing === 'east' || facing === 'west' ? 2 : 0;
    return walkExterior(loaded, approaches[i], at, orient([x + .6, y, z + .5], 0)[cross]);
  });
  assert.equal(exterior.length, 2);
  for (const open of [false, true]) {
    for (const at of doorCells) assert.ok(loaded.updatePack2State(...at, { ...loaded.getPack2State(...at), open }));
    for (const { x, y, z } of doors) assert.equal(collides(loaded, ...orient([x + .6, y, z + .5], 0)), !open);
  }
  return { navigation, exterior, verifiedDoorPairs: doors.length };
}

function upperConstruction(loaded, cells) {
  const sections = new Map();
  for (const [x, y, z] of cells) {
    const section = [chunkCoord(x), chunkCoord(z), runtimeSectionForY(y)];
    if (section[2] > 0) sections.set(runtimeMeshKey(...section), section);
  }
  let maximumUpperBytes = 0;
  for (const [key, section] of sections) {
    const terrain = meshChunk(loaded, ...section), water = pack2WaterSectionVertices(loaded, ...section);
    const fixtures = meshManual14Chunk(loaded.manual14Layer, ...section);
    const roof = loaded.pack3Runtime?.chunkMesh(...section, { maxVertices: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT });
    const total = terrain.byteLength + water.byteLength + fixtures.opaque.byteLength + fixtures.transparent.byteLength +
      loaded.pack5Layer.upperMesh(key).byteLength + (roof?.byteLength ?? 0);
    assert.ok(total <= UPPER_SECTION_BYTES, 'Original upper section limit at ' + key);
    maximumUpperBytes = Math.max(maximumUpperBytes, total);
  }
  return { upperSections: sections.size, maximumUpperBytes };
}

export function auditRedwashCounter(serviceFixture, extensionFixture, verifyPlacement, atCounter) {
  const { blueprint, candidate: { plan, approaches } } = serviceFixture;
  const scope = villagePlacementStageScope(serviceFixture.record);
  const { stage } = openVillagePlacementStage(extensionFixture.record, scope);
  assert.ok(stage?.extension, 'Invalid Redwash extension');
  const { seed, staged } = stage;
  const storage = storageForVillageImage(seed, staged);
  const { world } = openM2World(storage, planM2WorldChoice(String(seed)));
  mountConstruction(world, storage);
  const before = readVillagePlacementSave(storage, seed);
  const orient = tradePlacementTransform(blueprint, plan);
  const door = blueprint.openings.filter(row => row.type === 'entrance')[1];
  const lane = orient([door.x + .6, door.y, door.z + .5], 0)[2];
  const exterior = walkExterior(world, approaches[1], plan.entrances[1].at, lane);
  let pose = { x: exterior.from[0], feet: exterior.from[1], z: exterior.from[2], onGround: true };
  let active = world, current = true;
  const open = () => openRedwashCounter({ getWorld: () => active, readPlayer: () => pose, blueprint, plan,
    isCurrentPlacement: row => current && verifyPlacement(row) });
  const counter = open();
  assert.ok(counter);
  assert.equal(counter.read(), null, 'Outside the counter cell');

  const [x, feet, z] = exterior.to;
  pose = { x, feet, z, yaw: -Math.PI / 2, vX: 0, vZ: 0, vY: 0, onGround: true, coyote: 0, jumpBuffer: 0 };
  const target = [counter.point[0] + .5, counter.point[1], counter.point[2] + .5];
  for (let i = 0; i < 180 && !counter.read(); i++) {
    pose.yaw = Math.atan2(target[0] - pose.x, target[2] - pose.z);
    assert.equal(stepPlayer(world, pose, { forward: 1 }, 1 / 60).hitWall, false, 'Native counter approach');
  }
  assert.deepEqual(counter.read()?.point, counter.point);
  atCounter?.(counter.read);
  const arrived = { ...pose };
  pose.onGround = false;
  assert.equal(counter.read(), null);
  pose = arrived;
  current = false;
  assert.equal(counter.read(), null);
  current = true;
  active = null;
  assert.equal(counter.read(), null);
  active = world;
  const edit = [counter.point[0], 31, counter.point[2]];
  assert.equal(world.get(...edit), BLOCK.AIR);
  assert.equal(world.set(...edit, BLOCK.STONE), true);
  assert.equal(world.set(...edit, BLOCK.AIR), true);
  assert.equal(counter.read(), null);
  assert.deepEqual(readVillagePlacementSave(storage, seed), before);
  return { point: counter.point, arrival: [arrived.x, arrived.feet, arrived.z], nativeWalked: true,
    outsideRefused: true, airborneRefused: true, revokedPlacementRefused: true, foreignWorldRefused: true,
    revertedEditRefused: true, saveBytesPreserved: true };
}

export function replayVillageExtension({ sourceFixture, expectedSourceSha256, seed, site, additions, planBuildingPlacement,
  buildHearthsDoorSuccessor, hearthsDoorCrossing, traceTradeNavigation, waterAccess, captureStage, measureStage,
  preparePlot = prepareHearthVillagePlacement, extension = 'first-six', retainedRoutes = [], predecessorHouse }) {
  assert.equal(createHash('sha256').update(sourceFixture.record).digest('hex'), expectedSourceSha256);
  const identity = villagePlacementStageScope(sourceFixture.record);
  const { stage: previousStage } = openVillagePlacementStage(sourceFixture.record, { ...identity, seed, site: site.id });
  const firstHouse = predecessorHouse && previousStage?.plots.length === 1 && !previousStage.road &&
    previousStage.plots[0].canonicalId === predecessorHouse.plan.canonicalId &&
    matchesVillagePlacementPlans(sourceFixture.record, { ...identity, seed, site: site.id }, [predecessorHouse.plan]);
  assert.ok(firstHouse || previousStage?.road || previousStage?.extension ||
    (previousStage?.service && previousStage.service === sourceFixture.blueprint?.id),
    'Invalid verified predecessor stage');
  const { staged: original, plots: previousPlots, generator } = previousStage;
  const storage = storageForVillageImage(seed, original);
  const { world: staged } = openM2World(storage, planM2WorldChoice(String(seed)));
  const layers = mountConstruction(staged, storage), prior = constructionRows(staged, layers);
  const targets = typeof additions === 'function' ? additions(staged) : additions;
  const placed = targets.map(({ blueprint, contract, candidate, reserved, tradeApproach, supportApproach, links, expectedNavigation }) => {
    const preflight = preparePlot(() => staged, site, contract, planBuildingPlacement, candidate,
      { isReserved: reserved, tradeApproach, supportApproach });
    assert.ok(preflight.ok, preflight.reason);
    const { plan, approaches } = candidate;
    if (tradeApproach) {
      const orient = tradePlacementTransform(blueprint, plan);
      const doors = placeVillageTrade(staged, layers, blueprint, candidate, orient);
      const cells = blueprint.voxels.map(({ x, y, z }) => orient([x, y, z]));
      return { blueprint, candidate, plan, approaches, orient, links, cells, expectedNavigation, ...doors };
    }
    const overlay = buildHearthsDoorSuccessor(blueprint), { at, playerAt } = housePositions(overlay, plan);
    placeHouse(staged, layers, overlay, plan, at, candidate.approachFill);
    const cells = overlay.staticPlacements.map(placement => at(placement.at));
    return { plan, overlay, approach: approaches[0], approachFill: candidate.approachFill, at, playerAt, links, cells };
  });
  const { loaded, reloaded } = reopenVillage(staged, { storage, staged, layers });
  assertConstructionRetained(prior, constructionRows(loaded, reloaded));
  function walkLink(route) {
    const points = route.map(([x, feet, z]) => loaded.get(x, feet - 1, z) === VILLAGE_ROAD_PAVING_ID ?
      pavedRoadPosition(loaded, x, feet, z) : { x, feet, z });
    const forward = traverseRetainedDescent(loaded, points), reverse = traverseRetainedDescent(loaded, points.toReversed());
    assert.ok(forward.ok && reverse.ok, 'Linked settlement route');
    return { forward, reverse };
  }
  const buildings = placed.map(placement => {
    const travel = placement.overlay ? walkHouse(loaded, placement, hearthsDoorCrossing) :
      verifyTradeTravel(loaded, placement, traceTradeNavigation, placement.expectedNavigation ?? 542);
    const links = placement.links.map(({ route }) => walkLink(route));
    return { id: placement.plan.canonicalId, ...travel, links };
  });
  const predecessor = firstHouse ? walkHouse(loaded, { ...predecessorHouse,
    ...housePositions(predecessorHouse.overlay, predecessorHouse.plan) }, hearthsDoorCrossing) : null;
  const retained = placed.length ? retainedRoutes.map(walkLink) : [];
  assert.deepEqual(loaded.pack2Snapshot(), staged.pack2Snapshot());
  let stage;
  if ((captureStage || measureStage) && placed.length) {
    const scope = { site: site.id, seed, generator };
    const ownedSave = { includePack3: Object.hasOwn(original, 'pack3') };
    const reopenedBytes = readVillagePlacementSave(storage, seed, ownedSave);
    let record;
    try {
      record = encodeVillagePlacementStage({ ...scope,
        plans: [...previousPlots, ...placed.map(row => row.plan)], before: original,
        staged: reopenedBytes, extension });
    } catch (error) {
      if (captureStage || error.message !== 'Village stage exceeds its save budget') throw error;
      stage = { rejected: error.message };
    }
    if (record) {
      stage = { bytes: Buffer.byteLength(record), sha256: createHash('sha256').update(record).digest('hex') };
      if (measureStage) {
        assert.equal(inspectVillagePlacementStage(storageForVillageImage(seed, original), record, scope).state, 'prior');
        assert.equal(inspectVillagePlacementStage(storage, record, scope).state, 'staged');
        const broken = storageForVillageImage(seed, reopenedBytes);
        broken.setItem(worldSlotKey(seed), original.base[0]);
        assert.equal(inspectVillagePlacementStage(broken, record, scope).state, 'journal-recoverable');
        assert.deepEqual(repairVillagePlacementStage(broken, record, scope, () => false),
          { ok: false, state: 'write-authority' });
        assert.deepEqual(repairVillagePlacementStage(broken, record, scope, () => true),
          { ok: true, state: 'staged', repaired: true });
        assert.deepEqual(readVillagePlacementSave(broken, seed, ownedSave), reopenedBytes);
        stage = { ...stage, format: JSON.parse(record).version, exactJournalRepair: true };
      }
      if (captureStage) {
        const builds = placed.map(row => row.overlay ? { overlay: row.overlay, plan: row.plan,
          ...(row.approachFill?.length ? { approachFill: row.approachFill } : {}),
          ...(row.overlay.doors.length ? { door: row.at(row.overlay.doors[0].cells[0]) } :
            { entrance: row.plan.entrances[0].at }) } : { blueprint: row.blueprint,
          candidate: row.candidate, door: row.doorCells[0] });
        const neighborhood = placed.filter(row => row.overlay).map(({ plan, approach, links }) => ({
          plan, approaches: [approach], routes: links.map(({ route }) => route),
        }));
        captureStage({ record, builds, neighborhood, access: buildings[0].exterior?.[0] ?? buildings[0].exteriorWalk });
      }
    }
  }
  return { ...replaySnapshot(loaded, reloaded, staged), buildings,
    ...(predecessor ? { predecessor } : {}),
    ...(retained.length ? { retainedRoutes: retained } : {}),
    ...upperConstruction(loaded, placed.flatMap(placement => placement.cells)), priorConstructionRetained: true,
    ...(waterAccess ? { water: replayOasisWalk(loaded, waterAccess.route, waterAccess.oasis, null, true) } : {}),
    ...(stage ? { stage } : {}) };
}

export async function auditVillageCohortStage({ world, plots, site, reviewReceipt, durably, resumePartial, cohort, finalize, startup }) {
  const prepared = await stageVillagePlots(world, plots);
  const seed = world.seed;
  reopenVillage(world, prepared);
  const expected = readVillagePlacementSave(prepared.storage, seed);
  const scope = { site, seed, generator: world.base.generationProfile.generator };
  const record = encodeVillagePlacementStage({ ...scope, plans: plots.map(plot => plot.plan),
    before: prepared.before, staged: expected });
  if (startup) return auditVillageStartup({ scope, prepared, record, expected, reviewReceipt });
  if (finalize) return auditVillageFinalization({ world, cohort, scope, prepared, record, expected, reviewReceipt });
  if (cohort) return auditVillageCohortPreflight({ world, cohort, scope, prepared, record, expected, reviewReceipt });
  if (resumePartial) return auditPartialVillage({ scope, prepared, record, expected });
  if (durably) return auditDurableVillage({ scope, prepared, record, expected, reviewReceipt });
  if (reviewReceipt) return reviewReceipt({ storage: prepared.storage, scope, record });
  const directory = await mkdtemp(join(tmpdir(), 'mythwrought-village-stage-'));
  let reopened;
  try {
    const path = join(directory, 'stage.json');
    await writeFile(path, record, { flag: 'wx' });
    reopened = await readFile(path, 'utf8');
  } finally {
    await rm(directory, { recursive: true });
  }
  assert.equal(reopened, record);
  const inspect = storage => inspectVillagePlacementStage(storage, reopened, scope);
  const authorize = candidate => candidate === seed;
  const repair = storage => repairVillagePlacementStage(storage, reopened, scope, authorize);
  assert.equal(inspect(prepared.storage).state, 'staged');
  const corrupt = { ...JSON.parse(reopened), checksum: '00000000' };
  assert.equal(inspectVillagePlacementStage(prepared.storage, JSON.stringify(corrupt), scope).state, 'invalid-stage');
  assert.equal(inspectVillagePlacementStage(prepared.storage, reopened, { ...scope, seed: 10301 }).state, 'foreign-stage');

  const failures = {};
  for (const [label, key, failedOwner, classification] of [
    ['pack2Journal', pack2StorageKey(seed) + '-journal', 'pack2', 'partial'],
    ['baseJournal', worldSlotKey(seed) + SAVE_JOURNAL_SUFFIX, 'base', 'partial'],
    ['basePrimary', worldSlotKey(seed), 'base', 'journal-recoverable'],
  ]) {
    const { storage, staged } = await stageVillagePlots(world, plots);
    const fault = { getItem: storage.getItem, setItem(name, bytes) {
      if (name === key) throw Error('Injected ' + label + ' failure');
      storage.setItem(name, bytes);
    } };
    const saved = saveM2World(fault, staged);
    assert.equal(saved.ok, false);
    assert.equal(saved.stage, failedOwner);
    assert.match(saved.reason, /Injected/);
    const observed = readVillagePlacementSave(storage, seed);
    const result = inspect(storage);
    assert.equal(result.state, classification);
    const recovered = repair(storage);
    if (classification === 'journal-recoverable') {
      assert.deepEqual(recovered, { ok: true, state: 'staged', repaired: true });
      assert.deepEqual(readVillagePlacementSave(storage, seed), expected);
    } else {
      assert.deepEqual(recovered, { ok: false, state: 'partial' });
      assert.deepEqual(readVillagePlacementSave(storage, seed), observed);
    }
    failures[label] = { failedOwner, result, recovered };
  }

  const [x, y, z] = plots[0].plan.origin;
  const later = openM2World(prepared.storage, planM2WorldChoice(String(seed))).world;
  assert.equal(later.placePack2(x + 100, y + 20, z, WATER_CANDIDATE_ID, waterCell()), true);
  assert.equal(savePack2LiveWorld(prepared.storage, later).ok, true);
  const intervening = readVillagePlacementSave(prepared.storage, seed);
  assert.equal(inspect(prepared.storage).state, 'unknown-bytes');
  assert.deepEqual(repair(prepared.storage), { ok: false, state: 'unknown-bytes' });
  assert.deepEqual(readVillagePlacementSave(prepared.storage, seed), intervening);
  return { recordBytes: Buffer.byteLength(reopened), recordSha256: createHash('sha256').update(reopened).digest('hex'),
    wrongScopeRefused: true, corruptRecordRefused: true, newPlayerWritePreserved: true, failures };
}

function startVillagePlacementFixture(raw, scope, prepared) {
  const storage = storageForVillageImage(scope.seed, prepared.before, mountainV8Storage(raw));
  return { storage, options: { storage: raw, isolated: true, scope,
    verifyWriteAuthority: who => who.seed === scope.seed && who.isolated } };
}

async function verifySupportedTownCohort({ world, site, prepared, expected, scope, record, plots, planBuildingPlacement }) {
  const { seed } = scope;
  const { storage, options } = startVillagePlacementFixture(memoryStorage(), scope, prepared);
  const params = { getWorld: () => world, site, plots, planBuildingPlacement };
  assert.equal(prepareHearthTownCohort(params).ok, false);
  const cohort = prepareHearthTownCohort({ ...params, supportApproach: true });
  assert.equal(cohort.ok, true);
  const placed = await cohort.place({ ...options, record, writeNative(writes) {
    const result = saveNativeVillage(writes, seed, prepared.positioned);
    assert.equal(result.ok, true, result.reason);
  } });
  assert.equal(placed.state, 'staged');
  assert.deepEqual(readVillagePlacementSave(storage, seed), expected);
  return { plots: plots.length, identicalOwnerBytes: true, missingSupportPreflightRefused: true };
}

function saveNativeVillage(writes, seed, positioned) {
  const { world } = openM2World(writes, planM2WorldChoice(String(seed)));
  const layers = mountConstruction(world, writes, { includePack3: positioned.some(plotUsesPack3) });
  placePositionedHouses(world, layers, positioned);
  return saveM2World(writes, world);
}

async function auditVillageStartup({ scope, prepared, record, expected, reviewReceipt }) {
  const { seed, generator } = scope;
  const raw = memoryStorage();
  const { storage, options } = startVillagePlacementFixture(raw, scope, prepared);
  const witness = villagePlacementWitnessKey(seed);
  const boot = (readCommittedReceipt, start, activeGenerator = generator) => withReconciledVillageWorld({
    storage: raw, isolated: true, seed, generator: activeGenerator, readCommittedReceipt,
    verifyWriteAuthority: scope => scope.seed === seed && scope.isolated,
  }, start);
  const notMounted = () => assert.fail('An unresolved placement started a writable session');
  const noReceipt = () => assert.fail('A placement receipt was requested unexpectedly');
  assert.deepEqual(await boot(noReceipt, status => status), { ok: true, state: 'empty' });
  await withVillagePlacementOwner(options, async owner => assert.equal((await owner.prepare(record)).state, 'prior'));
  assert.deepEqual(await boot(noReceipt, notMounted), { ok: false, state: 'prior' });
  assert.deepEqual(await boot(noReceipt, notMounted, WORLD_ASCENSION_SANDS_GENERATOR), { ok: false, state: 'foreign-stage' });
  storage.setItem(witness, '{damaged');
  assert.deepEqual(await boot(noReceipt, notMounted), { ok: false, state: 'invalid-stage' });
  assert.equal(storage.getItem(witness), '{damaged');
  assert.deepEqual(readVillagePlacementSave(storage, seed), prepared.before);
  storage.setItem(witness, record);

  const primary = worldSlotKey(seed);
  const store = raw.setItem;
  raw.setItem = (key, bytes) => {
    if (key === V8_STORAGE_PREFIX + primary) throw Error('Injected primary interruption');
    store(key, bytes);
  };
  const interrupted = await withVillagePlacementOwner(options, owner => owner.apply(writes => {
    const result = saveNativeVillage(writes, seed, prepared.positioned);
    assert.equal(result.ok, false);
    assert.match(result.reason, /Injected primary interruption/);
  }));
  assert.equal(interrupted.state, 'journal-recoverable');
  raw.setItem = store;
  assert.deepEqual(await boot(() => ({ ok: false, reason: 'not-committed' }), notMounted),
    { ok: false, state: 'receipt-unverified' });
  assert.equal(storage.getItem(witness), record);
  assert.deepEqual(readVillagePlacementSave(storage, seed), expected);
  let committed;
  const receipt = reviewReceipt({ storage, scope, record, observeReceipt: result => { committed = result; } });
  const mounted = await boot(reference => {
    assert.equal(reference, committed.receipt.request.evidence);
    return committed;
  }, async status => {
    assert.equal(storage.getItem(witness), null);
    const rival = await withVillagePlacementOwner(options, notMounted);
    assert.deepEqual(rival, { ok: false, state: 'busy' });
    return status;
  });
  assert.deepEqual(mounted, { ok: true, state: 'finalized', revision: 1 });
  assert.deepEqual(readVillagePlacementSave(storage, seed), expected);
  assert.equal(storage.getItem(SELECTED_SEED_KEY), String(seed));
  return { receipt, emptySlotMounted: true, priorWitnessRefused: true, foreignProfileRefused: true,
    damagedWitnessPreserved: true, exactJournalRecovered: true, missingReceiptBlockedStartup: true,
    siteDiscoveredAtStartup: true, finalizedUnderSameLockAsStartup: true, physicalBytesPreserved: true };
}

async function auditVillageFinalization({ world, cohort, scope, prepared, record, expected, reviewReceipt }) {
  const { seed } = scope;
  const { storage, options } = startVillagePlacementFixture(memoryStorage(), scope, prepared);
  const witnessKey = villagePlacementWitnessKey(seed);
  const preflight = prepareHearthVillageCohort({ ...cohort, getWorld: () => world });
  assert.equal(preflight.ok, true);
  const staged = await preflight.place({ ...options, record, writeNative(writes) {
    assert.equal(saveNativeVillage(writes, seed, prepared.positioned).ok, true);
  } });
  assert.equal(staged.state, 'staged');
  let committed;
  const receiptEvidence = reviewReceipt({ storage, scope, record, observeReceipt: result => { committed = result; } });
  const expectedReference = committed.receipt.request.evidence;
  const finalize = read => withVillagePlacementOwner(options, owner => owner.finalize(read));
  assert.deepEqual(await finalize(() => ({ ...committed, replayed: false })), { ok: false, state: 'receipt-unverified' });
  assert.deepEqual(await finalize(() => ({ ...committed,
    receipt: { ...committed.receipt, outcome: expectedReference + ' ' } })), { ok: false, state: 'receipt-unverified' });
  assert.equal(storage.getItem(witnessKey), record);
  assert.deepEqual(await finalize(() => {
    storage.setItem(witnessKey, record + ' ');
    return committed;
  }), { ok: false, state: 'stale-finalization' });
  assert.equal(storage.getItem(witnessKey), record + ' ');
  storage.setItem(witnessKey, record);

  let authorized = true;
  await assert.rejects(withVillagePlacementOwner({ ...options, verifyWriteAuthority: () => authorized },
    owner => owner.finalize(() => { authorized = false; return committed; })), /authority expired/);
  assert.equal(storage.getItem(witnessKey), record);
  assert.deepEqual(await finalize(reference => {
    assert.equal(reference, expectedReference);
    return committed;
  }), { ok: true, state: 'finalized', revision: committed.receipt.revision });
  assert.equal(storage.getItem(witnessKey), null);
  assert.deepEqual(await finalize(() => assert.fail('An empty slot needs no receipt')), { ok: false, state: 'empty' });
  assert.deepEqual(readVillagePlacementSave(storage, seed), expected);
  assert.equal(storage.getItem(SELECTED_SEED_KEY), String(seed));
  return { receipt: receiptEvidence, uncommittedReceiptRefused: true, wrongReceiptRefused: true,
    changedWitnessPreserved: true, revokedOwnerRefused: true, witnessSlotReleased: true,
    physicalBytesPreserved: true };
}

async function auditVillageCohortPreflight({ world, cohort, scope, prepared, record, expected, reviewReceipt }) {
  const { seed } = scope;
  const raw = memoryStorage();
  const { storage, options } = startVillagePlacementFixture(raw, scope, prepared);
  const witnessKey = villagePlacementWitnessKey(seed);
  const first = prepared.positioned[0].plan;
  const cell = [first.origin[0], 30, first.origin[2]];
  const editThenRevert = () => {
    const snapshot = world.save();
    assert.equal(world.get(...cell), BLOCK.AIR);
    assert.equal(world.set(...cell, BLOCK.STONE), true);
    assert.equal(world.set(...cell, BLOCK.AIR), true);
    assert.deepEqual(world.save(), snapshot);
  };
  const [firstPlot, secondPlot] = cohort.plots;
  const firstBounds = firstPlot.candidate.plan.bounds;
  const preflight = {
    village: [surveyHearthVillagePlot, prepareHearthVillagePlacement, prepareHearthVillageCohort],
    town: [surveyHearthTownPlot, prepareHearthTownPlacement, prepareHearthTownCohort],
    city: [surveyHearthCityPlot, prepareHearthCityPlacement, prepareHearthCityCohort],
  };
  const { classification } = cohort.site;
  const [surveyPlot, preparePlot, prepareCohort] = preflight[classification];
  const { candidate: overlapping } = surveyPlot(world, cohort.site, secondPlot.contract,
    cohort.planBuildingPlacement, { radius: 48, ...(classification !== 'village' ? { centers: [firstBounds.min] } : {}), acceptPlacement({ plan: { bounds } }) {
      return [0, 2].every(axis => bounds.min[axis] < firstBounds.max[axis] && bounds.max[axis] > firstBounds.min[axis]);
    } });
  assert.ok(overlapping, 'Expected two independently valid but overlapping plots on the signed terrain');
  assert.equal(preparePlot(() => world, cohort.site, secondPlot.contract,
    cohort.planBuildingPlacement, overlapping).ok, true);
  const combined = plots => prepareCohort({ ...cohort, plots, getWorld: () => world });
  assert.deepEqual(combined([firstPlot, { ...secondPlot, candidate: overlapping }]), { ok: false, state: 'plot-reserved' });
  assert.deepEqual(combined([firstPlot, firstPlot]), { ok: false, state: 'duplicate-building' });
  assert.equal(storage.getItem(witnessKey), null);
  assert.deepEqual(readVillagePlacementSave(storage, seed), prepared.before);

  let activeWorld = world;
  const issue = () => {
    const preflight = prepareCohort({ ...cohort, getWorld: () => activeWorld });
    assert.equal(preflight.ok, true);
    return preflight;
  };
  const writeNative = () => assert.fail('Rejected placement called a save owner');
  const refusal = async (preflight, state, stage = record) => {
    assert.deepEqual(await preflight.place({ ...options, record: stage, writeNative }), { ok: false, state });
    assert.equal(storage.getItem(witnessKey), null);
    assert.deepEqual(readVillagePlacementSave(storage, seed), prepared.before);
  };
  const stale = issue();
  editThenRevert();
  await refusal(stale, 'stale-world-revision');
  const switched = issue();
  activeWorld = openM2World(storage, planM2WorldChoice(String(seed))).world;
  await refusal(switched, 'world-changed');
  activeWorld = world;
  const plans = prepared.positioned.map(plot => plot.plan);
  const other = encodeVillagePlacementStage({ ...scope, before: prepared.before, staged: expected,
    plans: [first, { ...plans[1], sourceVersion: '0'.repeat(64) }] });
  await refusal(issue(), 'unmatched-stage', other);

  const interrupted = issue();
  const separate = startVillagePlacementFixture(memoryStorage(), scope, prepared);
  await assert.rejects(interrupted.place({ ...separate.options, record, writeNative(writes) {
    assert.equal(separate.storage.getItem(witnessKey), record);
    editThenRevert();
    writes.setItem(worldSlotKey(seed), expected.base[0]);
  } }), /authority expired/);
  assert.deepEqual(readVillagePlacementSave(separate.storage, seed), prepared.before);

  const placed = await issue().place({ ...options, record, writeNative(writes) {
    assert.equal(storage.getItem(witnessKey), record);
    const saved = saveNativeVillage(writes, seed, prepared.positioned);
    assert.equal(saved.ok, true, saved.reason);
  } });
  assert.equal(placed.state, 'staged');
  assert.deepEqual(readVillagePlacementSave(storage, seed), expected);
  const receipt = reviewReceipt?.({ storage, scope, record });
  return { recordSha256: createHash('sha256').update(record).digest('hex'),
    overlappingPlotsRefusedBeforeWitness: true, duplicateBuildingsRefusedBeforeWitness: true,
    revertedEditRefusedBeforeWitness: true, worldSwitchRefusedBeforeWitness: true,
    differentVersionRefusedBeforeWitness: true, midPlacementRevocationPreservedSaves: true,
    validCohortPlacedExactOwnerBytes: true, ...(receipt ? { receipt } : {}) };
}

async function auditDurableVillage({ scope, prepared, record, expected, reviewReceipt }) {
  const { seed } = scope;
  const storageFlag = process.execArgv.find(arg => arg.startsWith('--localstorage-file='));
  assert.ok(storageFlag, 'Use --localstorage-file with a fresh disposable fixture');
  const backing = globalThis.localStorage;
  assert.equal(backing.length, 0, 'Village restart fixture must start with empty Web Storage');
  const raw = {
    getItem: key => backing.getItem(key),
    setItem: (key, value) => backing.setItem(key, value),
    removeItem: key => backing.removeItem(key),
    key: index => backing.key(index),
    get length() { return backing.length; },
  };
  const primary = worldSlotKey(seed);
  raw.setItem(primary, 'ordinary slot sentinel');
  const { storage, options } = startVillagePlacementFixture(raw, scope, prepared);
  const witnessKey = villagePlacementWitnessKey(seed);
  let leaked, nativeWrites = 0, rejectWitness = true;
  const originalWrite = raw.setItem;
  raw.setItem = (key, value) => {
    if (key === V8_STORAGE_PREFIX + witnessKey) {
      if (rejectWitness) throw Error('Injected witness quota failure');
    } else {
      assert.equal(storage.getItem(witnessKey), record, 'Native writes require a durable witness');
      nativeWrites++;
    }
    if (key === V8_STORAGE_PREFIX + primary) throw Error('Injected primary interruption');
    originalWrite(key, value);
  };
  await withVillagePlacementOwner(options, async owner => {
    await assert.rejects(owner.prepare(record), /Injected witness quota failure/);
    assert.equal((await owner.apply(() => assert.fail('Writer ran without a witness'))).state, 'empty');
    rejectWitness = false;
    assert.equal((await owner.prepare(record)).state, 'prior');
    assert.equal((await owner.prepare(record + ' ')).state, 'witness-conflict');
    const competing = await withVillagePlacementOwner({ ...options, scope: { ...scope, site: 'another-site' } },
      () => assert.fail('Second owner entered the same save slot'));
    assert.deepEqual(competing, { ok: false, state: 'busy' });
    const interrupted = await owner.apply(writes => {
      leaked = writes;
      assert.throws(() => writes.setItem(SELECTED_SEED_KEY, '999'), /outside the recorded save slot/);
      const result = saveNativeVillage(writes, seed, prepared.positioned);
      assert.equal(result.ok, false);
      assert.match(result.reason, /Injected primary interruption/);
    });
    assert.equal(interrupted.state, 'journal-recoverable');
    assert.throws(() => leaked.setItem(primary, 'stale'), /no longer active/);
  });
  const ownerModule = new URL('../../src/civilization/placement-owner.mjs', import.meta.url).href;
  const restart = `import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { withVillagePlacementOwner } from ${JSON.stringify(ownerModule)};
const scope = JSON.parse(process.argv[1]);
await withVillagePlacementOwner({ storage: localStorage, isolated: true, scope,
  verifyWriteAuthority: identity => identity.seed === scope.seed && identity.isolated }, owner => {
  const before = owner.read();
  assert.equal(before.state, 'journal-recoverable');
  assert.equal(createHash('sha256').update(before.record).digest('hex'), process.argv[2]);
  assert.deepEqual(owner.repair(), { ok: true, state: 'staged', repaired: true });
});`;
  execFileSync(process.execPath, ['--experimental-webstorage', storageFlag, '--input-type=module', '-e',
    restart, JSON.stringify(scope), createHash('sha256').update(record).digest('hex')]);
  const denied = await withVillagePlacementOwner({ ...options, verifyWriteAuthority: () => false },
    () => assert.fail('Denied host acquired the writer'));
  assert.deepEqual(denied, { ok: false, state: 'write-authority' });
  return withVillagePlacementOwner(options, owner => {
    assert.throws(() => leaked.removeItem(primary), /authority expired/);
    assert.equal(owner.read().state, 'staged');
    assert.deepEqual(readVillagePlacementSave(storage, seed), expected);
    const verifiedWriteCount = nativeWrites;
    assert.deepEqual(owner.repair(), { ok: true, state: 'staged', repaired: false });
    assert.equal((owner.read()).record, record);
    assert.equal(raw.getItem(primary), 'ordinary slot sentinel');
    assert.equal(storage.getItem(SELECTED_SEED_KEY), String(seed));
    const receipt = reviewReceipt({ storage, scope, record: owner.read().record });
    assert.equal(nativeWrites, verifiedWriteCount);
    return { durableBeforeWrite: true, witnessQuotaFailureRefused: true, competingWriterRefused: true,
      retiredWriterRefused: true, restartedFromJournalInNewProcess: true, repairReplayWroteNothing: true,
      ordinarySlotPreserved: true, receipt };
  });
}

async function auditPartialVillage({ scope, prepared, record, expected }) {
  const { seed } = scope;
  const cases = [];
  for (const [failure, failedOwner, key, interruptedState] of [
    ['pack2-journal', 'pack2', pack2StorageKey(seed) + '-journal', 'partial'],
    ['base-journal', 'base', worldSlotKey(seed) + SAVE_JOURNAL_SUFFIX, 'partial'],
    ['base-primary', 'base', worldSlotKey(seed), 'journal-recoverable'],
  ]) {
    const raw = memoryStorage();
    const { storage, options } = startVillagePlacementFixture(raw, scope, prepared);
    let fail = true, ownerWrites = 0;
    const put = raw.setItem;
    raw.setItem = (name, bytes) => {
      if (fail && name === V8_STORAGE_PREFIX + key) throw Error('Injected journal interruption');
      ownerWrites++;
      put(name, bytes);
    };
    const interrupted = await withVillagePlacementOwner(options, async owner => {
      assert.equal((await owner.prepare(record)).state, 'prior');
      return owner.apply(writes => {
        const result = saveNativeVillage(writes, seed, prepared.positioned);
        assert.equal(result.ok, false);
        assert.equal(result.stage, failedOwner);
        assert.match(result.reason, /Injected journal interruption/);
      });
    });
    assert.equal(interrupted.state, interruptedState);
    assert.equal(interrupted.record, record);
    const priorWrites = ownerWrites;
    if (interruptedState === 'partial') {
      assert.deepEqual(repairVillagePlacementStage(storage, record, scope, () => true), { ok: false, state: 'partial' });
    }
    assert.equal(ownerWrites, priorWrites);
    fail = false;
    await withVillagePlacementOwner(options, owner => {
      assert.deepEqual(owner.repair(), { ok: true, state: 'staged', repaired: true });
      assert.deepEqual(readVillagePlacementSave(storage, seed), expected);
      const completed = ownerWrites;
      assert.deepEqual(owner.repair(), { ok: true, state: 'staged', repaired: false });
      assert.equal(ownerWrites, completed);
    });
    assert.equal(storage.getItem(SELECTED_SEED_KEY), String(seed));
    const later = openM2World(storage, planM2WorldChoice(String(seed))).world;
    const [x, y, z] = prepared.positioned[0].plan.origin;
    assert.equal(later.placePack2(x + 100, y + 20, z, WATER_CANDIDATE_ID, waterCell()), true);
    assert.equal(savePack2LiveWorld(storage, later).ok, true);
    const intervening = readVillagePlacementSave(storage, seed);
    const completed = ownerWrites;
    await withVillagePlacementOwner(options, owner => {
      assert.deepEqual(owner.repair(), { ok: false, state: 'unknown-bytes' });
    });
    assert.equal(ownerWrites, completed);
    assert.deepEqual(readVillagePlacementSave(storage, seed), intervening);
    cases.push({ failure, interruptedState, interruptedOwners: interrupted.ownerStates, exactOwnersRestored: true,
      ...(interruptedState === 'partial' ? { standaloneRepairRefused: true } : {}),
      retryWroteNothing: true, interveningEditPreserved: true });
  }
  return { recordSha256: createHash('sha256').update(record).digest('hex'), cases };
}

/** Separate native owner saves under an injected failure in disposable storage. */
export async function auditVillageWriteFailures({ world, overlay, plan, observe }) {
  const results = [];
  for (const stage of ['journal', 'primary']) {
    const { storage, staged, layers, before } = await stageVillagePlot({ world, overlay, plan });
    const { seed } = staged;
    const failedKey = worldSlotKey(seed) + (stage === 'journal' ? SAVE_JOURNAL_SUFFIX : '');
    let failures = 0;
    const fault = {
      getItem: storage.getItem,
      setItem(key, value) {
        if (key === failedKey) {
          failures++;
          throw new Error('Injected base ' + stage + ' write failure');
        }
        storage.setItem(key, value);
      },
    };
    const saved = saveM2World(fault, staged);
    assert.equal(failures, 1);
    assert.equal(saved.ok, false);
    assert.equal(saved.stage, 'base');
    assert.equal(saved.partialCommit, true);
    assert.match(saved.reason, /Injected base/);

    const persisted = readVillagePlacementSave(storage, seed);
    assert.deepEqual(persisted.profile, before.profile);
    assert.equal(persisted.base[0], before.base[0]);
    assert.equal(persisted.pack2[0], JSON.stringify(staged.pack2Snapshot()));
    assert.equal(persisted.manual14[0], JSON.stringify(layers.manual14.snapshot()));
    assert.equal(persisted.pack5[0], JSON.stringify(layers.pack5.snapshot()));
    const opened = openM2World(storage, planM2WorldChoice(String(seed)));
    assert.deepEqual(opened.world.pack2Snapshot(), staged.pack2Snapshot());
    let manual14Restored, pack5Restored;
    if (stage === 'journal') {
      assert.equal(opened.source, 'primary');
      assert.equal(opened.recovered, false);
      assert.equal(persisted.base[1], before.base[1]);
      assert.deepEqual(opened.world.save(), world.save());
      const manual14 = createManual14SavedBridge(opened.world, storage);
      assert.match(manual14.blocked, /Missing certified structural mount/);
      assert.throws(() => createPack5LiveAdapter(opened.world, { storage }), /Stored Pack 5 construction is damaged/);
      manual14Restored = false;
      pack5Restored = false;
    } else {
      assert.equal(opened.source, 'journal');
      assert.equal(opened.recovered, true);
      assert.equal(JSON.parse(persisted.base[1]).raw, JSON.stringify(staged.save()));
      assert.deepEqual(opened.world.save(), staged.save());
      const reloaded = mountConstruction(opened.world, storage);
      assert.deepEqual(reloaded.manual14.snapshot(), layers.manual14.snapshot());
      assert.deepEqual(reloaded.pack5.snapshot(), layers.pack5.snapshot());
      manual14Restored = true;
      pack5Restored = true;
    }
    assert.deepEqual(readVillagePlacementSave(storage, seed), persisted);
    observe?.(stage, persisted, storage);
    const ownerEvidence = Object.fromEntries(Object.entries(persisted).map(([owner, values]) => [owner, {
      before: sha256(before[owner]), after: sha256(values),
    }]));
    results.push({ failedBaseWrite: stage, partialCommit: saved.partialCommit, ownerEvidence,
      reload: { baseSource: opened.source, baseEdits: opened.world.save().edits.length,
        pack2Cells: opened.world.pack2Snapshot().cells.length, manual14Restored, pack5Restored,
        recovered: opened.recovered },
    });
  }
  return results;
}

export async function auditVillageRecovery({ world, overlay, plan }) {
  const { storage, staged, before } = await stageVillagePlot({ world, overlay, plan });
  const { seed } = staged;
  const saved = saveM2World(storage, staged);
  assert.equal(saved.ok, true, saved.reason);
  const expected = readVillagePlacementSave(storage, seed);
  const classify = observed => classifyVillagePlacementRecovery(before, expected, observed);
  const prior = classify(before), complete = classify(expected), writeFailures = {};
  assert.equal(prior.state, 'prior');
  assert.equal(complete.state, 'staged');
  let partialJournal, retryAfterWriteFailure, journalRepair, journalRetry, authorityRefused, interveningBeforeRepair;
  await auditVillageWriteFailures({ world, overlay, plan, observe(stage, observed, interruptedStore) {
    writeFailures[stage] = classify(observed);
    const resolve = store => repairVillagePlacementSave(store, { seed, before, staged: expected,
      hasWriteAuthority: candidate => candidate === seed });
    if (stage === 'journal') {
      assert.deepEqual(resolve(interruptedStore), { ok: false, state: 'partial' });
      assert.deepEqual(readVillagePlacementSave(interruptedStore, seed), observed);
      return;
    }
    partialJournal = observed;
    authorityRefused = repairVillagePlacementSave(interruptedStore, { seed, before, staged: expected,
      hasWriteAuthority: () => false });
    assert.deepEqual(authorityRefused, { ok: false, state: 'write-authority' });
    assert.deepEqual(readVillagePlacementSave(interruptedStore, seed), observed);
    const interrupted = new Map(Array.from({ length: interruptedStore.length }, (_, i) => {
      const key = interruptedStore.key(i);
      return [key, interruptedStore.getItem(key)];
    }));
    const changedStore = { getItem: key => interrupted.get(key) ?? null,
      setItem: (key, value) => interrupted.set(key, value) };
    const foreign = openM2World(changedStore, planM2WorldChoice(String(seed))).world;
    const [x, y, z] = plan.origin;
    assert.equal(foreign.placePack2(x + 100, y + 20, z, WATER_CANDIDATE_ID, waterCell()), true);
    assert.equal(savePack2LiveWorld(changedStore, foreign).ok, true);
    const interveningBytes = readVillagePlacementSave(changedStore, seed);
    interveningBeforeRepair = resolve(changedStore);
    assert.deepEqual(interveningBeforeRepair, { ok: false, state: 'unknown-bytes' });
    assert.deepEqual(readVillagePlacementSave(changedStore, seed), interveningBytes);

    interruptedStore.setItem(SELECTED_SEED_KEY, '2026');
    const blockedPrimary = { getItem: interruptedStore.getItem, setItem(key, bytes) {
      if (key === worldSlotKey(seed)) throw Error('Injected primary failure during repair');
      interruptedStore.setItem(key, bytes);
    } };
    retryAfterWriteFailure = resolve(blockedPrimary);
    assert.deepEqual(retryAfterWriteFailure, { ok: false, state: 'write-failed', observed: 'journal-recoverable' });
    assert.deepEqual(readVillagePlacementSave(interruptedStore, seed), observed);

    const writes = [];
    const witnessed = { getItem: interruptedStore.getItem, setItem(key, value) {
      writes.push(key);
      interruptedStore.setItem(key, value);
    } };
    journalRepair = resolve(witnessed);
    assert.deepEqual(journalRepair, { ok: true, state: 'staged', repaired: true });
    assert.deepEqual(readVillagePlacementSave(interruptedStore, seed), expected);
    assert.equal(interruptedStore.getItem(SELECTED_SEED_KEY), '2026');
    journalRetry = resolve(witnessed);
    assert.deepEqual(journalRetry, { ok: true, state: 'staged', repaired: false });
    assert.equal(writes.length, 3);
    journalRepair = { ...journalRepair, writes };
  } });
  assert.equal(writeFailures.journal.state, 'partial');
  assert.equal(writeFailures.primary.state, 'journal-recoverable');

  const missingConstruction = classify({ ...partialJournal, manual14: before.manual14 });
  assert.equal(missingConstruction.state, 'partial');
  const [x, y, z] = plan.origin;
  assert.equal(staged.placePack2(x + 100, y + 20, z, WATER_CANDIDATE_ID, waterCell()), true);
  const intervening = saveM2World(storage, staged);
  assert.equal(intervening.ok, true, intervening.reason);
  const interveningOwnerWrite = classify(readVillagePlacementSave(storage, seed));
  assert.equal(interveningOwnerWrite.state, 'unknown-bytes');
  assert.equal(interveningOwnerWrite.ownerStates.pack2, 'unknown');
  return { prior, complete, writeFailures, missingConstruction, interveningOwnerWrite,
    retryAfterWriteFailure, journalRepair, journalRetry, authorityRefused, interveningBeforeRepair };
}
