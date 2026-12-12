import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { discoverProceduralSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, prepareHearthTownPlacement, surveyHearthTownPlot } from '../../src/civilization/village-plot.mjs';
import { WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { prepareOriginalInstitution, verifyOriginalInstitution } from './original-institution-placement.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { inspectSavedVillageStage, replayVillageCohort, replayVillagePlot } from './village-plot-replay.mjs';

const [builder, ...extra] = process.argv.slice(2);
const pair = extra[0] === '--paired-library';
assert.ok(builder && extra.length === Number(pair), 'Pass the pinned Builder checkout. Add --paired-library to replay the original Snow library connection.');
const canonicalId = 'r4:healers-house:snow:medium:01';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const load = path => import(pathToFileURL(resolve(builder, path)));
const [{ inherited, builderHead }, { createPlacementContract, planBuildingPlacement }, { hearthsDoorCrossing },
  shortlist, priorRoute, priorPlacement] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
  read('../../docs/developer-checkpoints/parallel/civilization/v55-snow-town-27206-native-layout.json'),
  read('../../docs/developer-checkpoints/evidence/2026-12-04/v331-northern-avalanche-native.json'),
  read('../../docs/developer-checkpoints/evidence/2026-12-04/v330-signed-snow-institutions-native.json'),
]);
assert.equal(shortlist.builderHead, builderHead);
assert.equal(shortlist.generator, generator);
assert.equal(shortlist.productionAdmitted, false);
const { sourceVersion, origin, turns, foundationCells } = shortlist.selected.find(row => row.id === canonicalId);
assert.equal(inherited.get(canonicalId).sourceVersion, sourceVersion);
assert.equal(await inherited.loadBlueprint(canonicalId, { settlement: 'town', version: sourceVersion }), null);
const blueprint = await inherited.inspectBlueprint(canonicalId, sourceVersion);
assert.equal(sha(JSON.stringify(blueprint)), sourceVersion);
const institution = prepareOriginalInstitution(blueprint, sourceVersion, createPlacementContract);
const { contract, overlay } = institution;
const old = priorPlacement.selection.find(row => row.canonicalId === canonicalId);
assert.equal(priorPlacement.placementSha256, priorRoute.stageSha256);
assert.equal(old.sourceVersion, sourceVersion);
assert.equal(priorRoute.placementVersion, sourceVersion);
assert.equal(old.turns, 0);
const localRoute = priorRoute.course.map(point => point.map((value, axis) => value - old.origin[axis]));
const waypoints = new Set(blueprint.navigation.map(({ at }) => at.join(',')));
assert.ok(localRoute.every(point => waypoints.has(point.map(Math.floor).join(','))));
for (const [point, room] of [[localRoute[0], 'waiting'], [localRoute.at(-1), 'treatment']])
  assert.deepEqual(point.map(Math.floor), blueprint.spaces.find(space => space.kind === room).access);

const [seed, rx, rz] = shortlist.site.id.split(':').slice(2).map(Number);
const fresh = () => new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const world = fresh();
const sourceSave = world.save(), sourceWater = world.pack2Snapshot();
const site = discoverProceduralSettlementSite(world, rx, rz);
assert.deepEqual(site, shortlist.site);
const options = { tradeApproach: true };
function exactPlot(placement, { origin: [x, y, z], turns, foundationCells }) {
  const [width, , depth] = placement.dimensions;
  const [w, d] = turns % 2 ? [depth, width] : [width, depth];
  const center = [x + Math.floor(w / 2), y, z + Math.floor(d / 2)];
  const { candidate } = surveyHearthTownPlot(world, site, placement, planBuildingPlacement, {
    ...options, centers: [center], radius: 1, stride: 1, acceptPlacement: ({ plan }) =>
      plan.turns === turns && plan.origin[0] === x && plan.origin[1] === y && plan.origin[2] === z,
  });
  assert.ok(candidate, placement.canonicalId);
  assert.equal(candidate.plan.foundationCells, foundationCells);
  return candidate;
}
const candidate = exactPlot(contract, { origin, turns, foundationCells });
const { plan, approaches, approachFill } = candidate;
const prepare = getWorld => prepareHearthTownPlacement(getWorld, site, contract, planBuildingPlacement, candidate, options);
const placementPreflight = prepare(() => world);
assert.equal(placementPreflight.ok, true);
let stage;
const native = await replayVillagePlot({ world, overlay, plan, approach: approaches[0], approachFill,
  doorCrossing: hearthsDoorCrossing, site, placementPreflight, capture: record => { stage = record; } });
assert.equal(native.exactLeasedWrite, true);
assert.deepEqual(world.save(), sourceSave);
assert.deepEqual(world.pack2Snapshot(), sourceWater);

const edited = fresh();
const protectedAt = [origin[0], plan.bounds.max[1] - 1, origin[2]];
assert.equal(edited.get(...protectedAt), BLOCK.AIR);
assert.equal(edited.set(...protectedAt, BLOCK.STONE), true);
const editSave = edited.save();
assert.deepEqual(prepare(() => edited), { ok: false, reason: 'plot-surface' });
assert.deepEqual(edited.save(), editSave);

const course = localRoute.map(housePositions(overlay, plan).playerAt);
const treatmentPoint = course.at(-2).map(Math.floor);
function checkCourse(loaded, course, appearance) {
  const { species } = ELDERWOOD_WORKERS.find(worker => worker.id === appearance);
  const positions = course.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
  const player = [traverseRetainedDescent(loaded, positions), traverseRetainedDescent(loaded, positions.toReversed())];
  const query = createWorldQuery(createM7MobCollisionReader(loaded), { resident: () => true });
  const worker = [walkResidentRoute(query, course, seed, species), walkResidentRoute(query, course.toReversed(), seed, species)];
  assert.ok([...player, ...worker].every(result => result.ok), JSON.stringify({ player, worker }));
  return { player, worker };
}
const proof = await inspectSavedVillageStage(stage, loaded => {
  const { rooms, fixtures } = verifyOriginalInstitution(loaded, blueprint, institution, plan, hearthsDoorCrossing);
  assert.equal(loaded.get(treatmentPoint[0], treatmentPoint[1] - 1, treatmentPoint[2]), BLOCK.WOOD);
  const { player, worker: healer } = checkCourse(loaded, course, 'aw:canopy-healer');
  return { rooms, fixtures: fixtures.length, player, healer };
});
let library;
if (pair) {
  const libraryPlot = shortlist.selected.find(row => row.category === 'library');
  const source = await inherited.inspectBlueprint(libraryPlot.id, libraryPlot.sourceVersion);
  assert.equal(sha(JSON.stringify(source)), libraryPlot.sourceVersion);
  const original = prepareOriginalInstitution(source, libraryPlot.sourceVersion, createPlacementContract);
  const publicLibrary = exactPlot(original.contract, libraryPlot);
  const reserves = [publicLibrary, candidate].map(hearthPlotReservation);
  const [from, to] = [publicLibrary, candidate].map(({ approaches }) => approaches[0].at(-1));
  const link = findVillageConnection(world, site, from, to, (x, z) => reserves.some(covers => covers(x, z)));
  assert.ok(link?.forward.ok && link.reverse.ok);
  assert.equal(link.route.length, shortlist.townPlotConnections.admitted[0]);
  const plots = [[publicLibrary, original.overlay], [candidate, overlay]].map(([plot, overlay]) =>
    ({ overlay, plan: plot.plan, approach: plot.approaches[0], approachFill: plot.approachFill }));
  const priorLibrary = await read('../../docs/developer-checkpoints/evidence/2026-12-04/v332-snow-library-librarian-native.json');
  assert.equal(priorLibrary.builderHead, builderHead);
  assert.equal(priorLibrary.sourceVersion, libraryPlot.sourceVersion);
  const { at, playerAt } = housePositions(original.overlay, publicLibrary.plan);
  const localLibrary = priorLibrary.course.map(point => point.map((value, axis) => value - priorLibrary.origin[axis]));
  const navigation = new Set(source.navigation.map(row => row.at.join(',')));
  assert.ok(localLibrary.every(point => navigation.has(point.map(Math.floor).join(','))));
  for (const [point, room] of [[localLibrary[0], 'catalogue'], [localLibrary.at(-1), 'reading-room']])
    assert.deepEqual(point.map(Math.floor), source.spaces.find(space => space.kind === room).access);
  const libraryCourse = localLibrary.map(playerAt);
  const reopened = await replayVillageCohort({ world, plots, connection: link.route, doorCrossing: hearthsDoorCrossing,
    inspect(loaded) {
      const { rooms, fixtures } = verifyOriginalInstitution(loaded, source, original, publicLibrary.plan, hearthsDoorCrossing);
      const doors = original.overlay.doors.filter(door => door.from === 'inside').map(door => at(door.portalAt));
      assert.equal(doors.length, 2);
      assert.ok(doors.every(door => loaded.getPack2State(...door)?.open));
      const { player, worker: librarian } = checkCourse(loaded, libraryCourse, 'aw:root-archivist');
      return { rooms, fixtures: fixtures.length, doors, player, librarian };
    },
  });
  assert.deepEqual(world.save(), sourceSave);
  assert.deepEqual(world.pack2Snapshot(), sourceWater);
  library = { plot: libraryPlot, route: { from, to, positions: link.route.length, sha256: sha(JSON.stringify(link.route)) },
    priorWorkdayPlacementSha256: priorLibrary.digest, course: libraryCourse, reopened };
}
console.log(JSON.stringify({ builderHead, site, generator, canonicalId, sourceVersion, origin, turns, foundationCells,
  stageSha256: sha(stage), priorRouteStageSha256: priorRoute.stageSha256, course, treatmentPoint, native, ...proof,
  ...(library ? { library } : {}), protectedEditPreserved: true, sourceSavePreserved: true, productionAdmitted: false }, null, 2));
