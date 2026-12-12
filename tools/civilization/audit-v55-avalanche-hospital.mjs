import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { discoverProceduralSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { prepareHearthTownPlacement, surveyHearthTownPlot } from '../../src/civilization/village-plot.mjs';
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
import { inspectSavedVillageStage, replayVillagePlot } from './village-plot-replay.mjs';

const [builder, ...extra] = process.argv.slice(2);
assert.ok(builder && !extra.length, 'Pass the pinned Builder checkout.');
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
const [width, , depth] = contract.dimensions;
const [w, d] = turns % 2 ? [depth, width] : [width, depth];
const center = [origin[0] + Math.floor(w / 2), origin[1], origin[2] + Math.floor(d / 2)];
const options = { tradeApproach: true };
const { candidate } = surveyHearthTownPlot(world, site, contract, planBuildingPlacement, {
  ...options, centers: [center], radius: 1, stride: 1, acceptPlacement: ({ plan }) =>
    plan.turns === turns && plan.origin.every((value, axis) => value === origin[axis]),
});
assert.ok(candidate);
const { plan, approaches, approachFill } = candidate;
assert.equal(plan.foundationCells, foundationCells);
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
const { species } = ELDERWOOD_WORKERS.find(worker => worker.id === 'aw:canopy-healer');
const proof = await inspectSavedVillageStage(stage, loaded => {
  const { rooms, fixtures } = verifyOriginalInstitution(loaded, blueprint, institution, plan, hearthsDoorCrossing);
  assert.equal(loaded.get(treatmentPoint[0], treatmentPoint[1] - 1, treatmentPoint[2]), BLOCK.WOOD);
  const positions = course.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
  const player = [traverseRetainedDescent(loaded, positions), traverseRetainedDescent(loaded, positions.toReversed())];
  const query = createWorldQuery(createM7MobCollisionReader(loaded), { resident: () => true });
  const healer = [walkResidentRoute(query, course, seed, species), walkResidentRoute(query, course.toReversed(), seed, species)];
  assert.ok([...player, ...healer].every(result => result.ok), JSON.stringify({ player, healer }));
  return { rooms, fixtures: fixtures.length, player, healer };
});
console.log(JSON.stringify({ builderHead, site, generator, canonicalId, sourceVersion, origin, turns, foundationCells,
  stageSha256: sha(stage), priorRouteStageSha256: priorRoute.stageSha256, course, treatmentPoint, native, ...proof,
  protectedEditPreserved: true, sourceSavePreserved: true, productionAdmitted: false }, null, 2));
