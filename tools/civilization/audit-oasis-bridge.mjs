import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { readOasisShoreTarget } from '../../src/civilization/oasis-shore-access.mjs';
import { villagePlacementWitnessKey, withVillagePlacementOwner } from '../../src/civilization/placement-owner.mjs';
import { readVillagePlacementSave, villagePlacementSaveKeys } from '../../src/civilization/placement-save-repair.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { prepareVillageBridgePlacement } from '../../src/civilization/road-placement.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { prepareVillageBridge } from '../../src/civilization/village-bridge.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { inspectSavedVillageStage, pavedRoadPosition, storageForVillageImage } from './village-plot-replay.mjs';
import { readNaturalOasisWater, surveyVillageOases } from './village-oasis-survey.mjs';

const [bundlePath, output, ...extra] = process.argv.slice(2);
const crossedSave = output?.startsWith('--crossed-save=') && output.slice('--crossed-save='.length);
assert.ok(bundlePath && !extra.length && (output === undefined || crossedSave), 'Pass the exact paved desert village bundle');
const parse = async path => JSON.parse(await readFile(path, 'utf8'));
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/v294-natural-oasis-village-native.json', import.meta.url);
const [original, bundle] = await Promise.all([parse(evidence), parse(bundlePath)]);
const { paved } = bundle;
const hash = value => createHash('sha256').update(value).digest('hex');
const pavedSha256 = hash(paved);
assert.equal(pavedSha256, original.materialized.paved.stageSha256);
const scope = villagePlacementStageScope(paved);
assert.deepEqual(scope, original.scope);
const { stage } = openVillagePlacementStage(paved, scope);
const { seed } = scope;
const primary = openVillagePlacementStage(bundle.placement, scope).stage;
const originalStorage = storageForVillageImage(seed, primary.before);
const naturalWorld = openM2World(originalStorage, planM2WorldChoice(String(seed))).world;
const site = discoverSettlementSite(naturalWorld, 2, -1);
assert.equal(site?.id, scope.site);
assert.deepEqual(site.center, original.center);
const { center, fishingSource, waterSha256 } = original.materialized.oasis;
const start = [1998, 9, -525], end = [2006, 9, -525];
const eastRoad = [2007, 9, -525];
const pose = ([x, feet, z]) => ({ x, feet, z });
const hashValue = value => hash(JSON.stringify(value));

const result = await inspectSavedVillageStage(paved, async (world, before) => {
  const { oases } = surveyVillageOases(world, site.center);
  const oasis = oases.find(row => row.center.every((entry, index) => entry === center[index]));
  assert.ok(oasis && oasis.water.length === 49);
  assert.equal(hashValue(oasis.water), waterSha256);
  const waterCells = oasis.water.map(({ at }) => at);
  const road = new Set(stage.road.map(({ at: [x, , z] }) => x + ',' + z));
  const reserved = (x, z) => road.has(x + ',' + z);
  const ports = { site, start, end, reserved };
  const storage = storageForVillageImage(seed, before);
  const placementOptions = { ...ports, getWorld: () => world, storage, plots: stage.plots };
  const ownerOptions = { storage, isolated: false, scope, verifyWriteAuthority: identity =>
    identity.site === scope.site && identity.seed === seed && identity.generator === scope.generator };
  const stale = prepareVillageBridge(world, ports);
  assert.ok(stale?.isCurrent());
  const stalePlacement = prepareVillageBridgePlacement(placementOptions);
  assert.ok(stalePlacement.ok);
  assert.equal(prepareVillageBridge(world, { ...ports, reserved: (x, z) =>
    reserved(x, z) || x === stale.deck[0][0] && z === stale.deck[0][2] }), null);
  assert.equal(prepareVillageBridge(world, { ...ports, end: [end[0], end[1], end[2] + 1] }), null);
  const changed = stale.deck[0];
  assert.ok(world.set(...changed, BLOCK.STONE));
  assert.ok(world.set(...changed, BLOCK.AIR));
  assert.equal(stale.isCurrent(), false);
  assert.deepEqual(await stalePlacement.place({ ...ownerOptions, record: stalePlacement.record }),
    { ok: false, state: 'stale-bridge' });
  assert.equal(storage.getItem(villagePlacementWitnessKey(seed)), null);
  assert.deepEqual(world.save(), JSON.parse(before.base[0]));
  const bridge = prepareVillageBridge(world, ports);
  assert.ok(bridge?.isCurrent() && bridge.deck.length === 7);

  const west = findVillageConnection(world, site, fishingSource.shore, start, reserved);
  assert.ok(west?.forward.ok && west.reverse.ok);
  assert.equal(world.get(eastRoad[0], eastRoad[1] - 1, eastRoad[2]), VILLAGE_ROAD_PAVING_ID);
  const walk = [...west.route.slice(0, -1).map(pose), ...bridge.route.map(pose), pavedRoadPosition(world, ...eastRoad)];
  assert.equal(traverseRetainedDescent(world, walk).ok, false, 'The crossing requires the supported deck');
  const placed = prepareVillageBridgePlacement(placementOptions);
  assert.ok(placed.ok);
  assert.equal(placed.record, stalePlacement.record);
  assert.equal((await placed.place({ ...ownerOptions, record: placed.record })).state, 'staged');
  const after = readVillagePlacementSave(storage, seed);
  const { stage: witness } = openVillagePlacementStage(placed.record, scope);
  assert.deepEqual(after, witness.staged);
  assert.deepEqual(witness.plots, stage.plots);
  for (const [owner, data] of Object.entries(before)) {
    if (owner !== 'base') assert.deepEqual(after[owner], data);
  }
  const [primaryKey] = villagePlacementSaveKeys(seed).base;
  storage.setItem(primaryKey, before.base[0]);
  const recovery = await withVillagePlacementOwner(ownerOptions, owner => {
    assert.equal(owner.read().state, 'journal-recoverable');
    return owner.repair();
  });
  assert.deepEqual(recovery, { ok: true, state: 'staged', repaired: true });
  assert.deepEqual(readVillagePlacementSave(storage, seed), after);
  const { world: reopened } = openM2World(storage, planM2WorldChoice(String(seed)));
  const additions = new Set(bridge.deck.map(at => at.join(',')));
  for (const key of additions) assert.equal(reopened.base.edits.get(key), BLOCK.WOOD);
  assert.equal(reopened.base.edits.size, world.base.edits.size + additions.size);
  for (const [key, id] of world.base.edits) assert.equal(reopened.base.edits.get(key), id);
  assert.deepEqual(reopened.pack2Snapshot(), world.pack2Snapshot());
  assert.deepEqual(readNaturalOasisWater(reopened, waterCells), oasis.water);
  for (const { at, state } of stage.road) assert.deepEqual(reopened.getPack2State(...at), state);
  const forward = traverseRetainedDescent(reopened, walk);
  const reverse = traverseRetainedDescent(reopened, walk.toReversed());
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
  const [shoreX, feet, shoreZ] = fishingSource.nativeArrival;
  const [tx, ty, tz] = fishingSource.stockRayTarget;
  const aimX = tx + .5 - shoreX, aimZ = tz + .5 - shoreZ;
  const aimY = ty + .6 - (feet + 1.55);
  const ray = readOasisShoreTarget(reopened, { x: shoreX, feet, z: shoreZ, onGround: true,
    yaw: Math.atan2(aimX, aimZ), pitch: Math.atan2(aimY, Math.hypot(aimX, aimZ)) });
  assert.deepEqual(ray?.hit, fishingSource.stockRayTarget);
  if (crossedSave) await writeFile(crossedSave, JSON.stringify({ scope, source: pavedSha256, witness: placed.record }), { flag: 'wx' });
  return { start, end, deck: bridge.deck, waterUnderDeck: bridge.water, westBankRoute: west.route,
    eastCobbles: eastRoad, forward, reverse, reclaimedSourceRevisionRefused: true,
    checkedWaterSources: waterCells.length, waterSha256, stockFishingTarget: ray.hit,
    preservedPaving: stage.road.length, savedTerrainSha256: hash(after.base[0]), coldTerrainAndPack2: true,
    originalOwnerImagesPreserved: true, interruptedPrimaryRepaired: true, bridgeExtension: placed.extension,
    bridgeStageSha256: hash(placed.record), bridgeStageBytes: Buffer.byteLength(placed.record) };
});
console.log(JSON.stringify({ ...scope, originalPavedSha256: pavedSha256, ...result }, null, 2));
