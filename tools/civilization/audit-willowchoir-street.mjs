import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { prepareCityRoadExtension } from '../../src/civilization/road-placement.mjs';
import { hearthPlotReservation } from '../../src/civilization/village-plot.mjs';
import { pavedRoadPosition, prepareCityRoad, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { inspectSavedVillage, storageForVillageImage } from './village-plot-replay.mjs';

const [stagePath, output, ...extra] = process.argv.slice(2);
const artifact = output?.startsWith('--stage=') && output.slice('--stage='.length);
assert.ok(stagePath && !extra.length && (output === undefined || artifact), 'Pass the exact v45 Willowcue theater stage');
const parse = async path => JSON.parse(await readFile(path, 'utf8'));
const evidenceDir = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [theater, templeProof, theaterProof, oldStreet] = await Promise.all([parse(stagePath),
  ...['service', 'theater', 'street'].map(name => parse(new URL('civ-v45-city-' + name + '-native.json', evidenceDir)))]);
const hash = value => createHash('sha256').update(value).digest('hex');
const sourceSha256 = hash(theater.record);
assert.equal(sourceSha256, theaterProof.service.replay.stage.sha256);
const scope = villagePlacementStageScope(theater.record);
const { stage } = openVillagePlacementStage(theater.record, scope);
const { seed } = scope;
const { witness: { site, buildings, connection }, roadCells } = oldStreet.district.replay;
assert.equal(site.id, scope.site);
const [{ roadIndex, route }] = templeProof.service.connections;
assert.deepEqual(route[0], connection.route[roadIndex]);
const reservations = [
  ...buildings.map(hearthPlotReservation),
  ...theater.builds.map(({ candidate }) => hearthPlotReservation(candidate)),
];
const reserved = (x, z) => reservations.some(holds => holds(x, z));
const identifyPaving = (world, [x, feet, z]) => world.get(x, feet - 1, z) === VILLAGE_ROAD_PAVING_ID
  ? pavedRoadPosition(world, x, feet, z) : { x, feet, z };

const result = await inspectSavedVillage(theater, async (world, before) => {
  const [x, feet, z] = route[0];
  assert.equal(world.get(x, feet - 1, z), VILLAGE_ROAD_PAVING_ID);
  const junction = pavedRoadPosition(world, x, feet, z);
  assert.ok(junction.feet < feet);
  const plan = prepareCityRoad(world, { site, route, reserved });
  assert.ok(plan?.isCurrent());
  assert.ok(plan.cells.every(({ at }) => at[0] !== x || at[2] !== z));
  const storage = storageForVillageImage(seed, before);
  const placement = prepareCityRoadExtension({ getWorld: () => world, storage, site, route, reserved, plots: stage.plots });
  assert.ok(placement.ok, JSON.stringify(placement));
  const written = await placement.place({ record: placement.record, storage, isolated: false, verifyWriteAuthority: identity =>
    identity.site === scope.site && identity.seed === seed && identity.generator === scope.generator });
  assert.equal(written.state, 'staged');
  const after = readVillagePlacementSave(storage, seed);
  const { stage: street } = openVillagePlacementStage(placement.record, scope);
  assert.deepEqual(after, street.staged);
  assert.deepEqual(street.plots, stage.plots);
  for (const owner of ['profile', 'manual14', 'pack5']) assert.deepEqual(after[owner], before[owner]);
  const { world: reopened } = openM2World(storage, planM2WorldChoice(String(seed)));
  assert.equal(reopened.pack2Cells.size, world.pack2Cells.size + plan.cells.length);
  for (const [key, cell] of world.pack2Cells) assert.deepEqual(reopened.pack2Cells.get(key), cell);
  for (const { at, state } of plan.cells) assert.deepEqual(reopened.getPack2State(...at), state);
  const walk = route.map(point => identifyPaving(reopened, point));
  const main = connection.route.map(point => identifyPaving(reopened, point));
  const traverse = path => {
    const forward = traverseRetainedDescent(reopened, path);
    const reverse = traverseRetainedDescent(reopened, path.toReversed());
    assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
    return { forward, reverse };
  };
  const branchWalk = traverse(walk);
  const originalWalk = traverse(main);
  if (artifact) await writeFile(artifact, JSON.stringify({ scope, sourceSha256, witness: placement.record }), { flag: 'wx' });
  return { junction, landings: [route[0], route.at(-1)], branchWalk, originalWalk, newCobbles: plan.cells.length,
    originalCobbles: roadCells, firstBranchCobble: plan.cells[0].at, originalPack2StatesExact: true,
    originalConstructionOwnersExact: true, extension: placement.extension,
    stageBytes: Buffer.byteLength(placement.record), stageSha256: hash(placement.record) };
});
console.log(JSON.stringify({ ...scope, sourceSha256, temple: templeProof.service.id, ...result }, null, 2));
