import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { surveySettlementBatched } from '../../src/civilization/settlement-survey.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { hearthPlotReservation, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { probeNaturalHearthEntrance, replaySurveyedSettlement, storageForVillageImage } from './village-plot-replay.mjs';

const [builder, censusFile, ...flags] = process.argv.slice(2);
const stageFlag = flags.find(flag => flag.startsWith('--stage='));
const stagePath = stageFlag?.startsWith('--stage=') && stageFlag.slice('--stage='.length);
const priorFlag = flags.find(flag => flag.startsWith('--after-paving='));
const priorPath = priorFlag?.slice('--after-paving='.length);
assert.ok(builder && censusFile && flags.length === [stageFlag, priorFlag].filter(Boolean).length &&
  (!stageFlag || stagePath) && (!priorFlag || priorPath),
  'Pass the pinned Builder and a native clearing census. Add --stage=PATH to export and --after-paving=PATH to start from a paved settlement in the same world.');
const load = path => import(pathToFileURL(resolve(builder, path)));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const [{ inherited, builderHead }, { createHearthFixtureContract }, { createPlacementContract, planBuildingPlacement },
  { buildHearthsDoorSuccessor, hearthsDoorCrossing }, censusBytes] = await Promise.all([
  openPinnedBuilderSources(builder), load('tools/building-pool/fixture-placement-contracts.mjs'),
  load('src/building-pool/unified/placement.mjs'), load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
  readFile(censusFile),
]);
const census = JSON.parse(censusBytes);
const { generator } = census;
const [seed, regionX, regionZ] = census.site.id.split(':').slice(-3).map(Number);
let world, priorSave, predecessor;
if (priorPath) {
  const { paved } = JSON.parse(await readFile(priorPath, 'utf8'));
  const scope = villagePlacementStageScope(paved);
  assert.ok(scope && scope.seed === seed && scope.generator === generator && scope.site !== census.site.id);
  const { stage } = openVillagePlacementStage(paved, scope);
  assert.ok(stage?.road?.length > 0);
  priorSave = stage.staged;
  const storage = storageForVillageImage(seed, priorSave);
  const opened = openM2World(storage, planM2WorldChoice(String(seed)));
  assert.equal(opened.source, 'primary');
  world = opened.world;
  mountSettlementConstruction(world, storage, { includePack3: Object.hasOwn(priorSave, 'pack3') });
  predecessor = { scope, pavedStageSha256: hash(paved), nativeSaveSha256: hash(JSON.stringify(priorSave)) };
} else world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = discoverSettlementSite(world, regionX, regionZ);
assert.deepEqual(site, census.site);
assert.equal(site.classification, 'village');
const mountain = site.biome === 'mountain';
assert.ok(mountain || site.biome === 'enchanted-forest');
const snapshot = () => ({ terrain: world.save(), pack2: world.pack2Snapshot() });
const before = snapshot();

const entries = new Map(), overlays = new Map();
const sources = mountain ? [
  ['house', '013'], ['house', '015'], ['house', '016'], ['bathhouse', '001'], ['farm-barn', '001'], ['stable', '004'],
] : [
  ['house', '014'], ['house', '010'], ['bathhouse', '001'], ['greenhouse', '001'], ['farm-barn', '001'], ['stable', '004'],
];
for (const [category, variant] of sources) {
  const id = ['r1', category, site.biome, 'small', variant].join(':');
  const { sourceVersion } = inherited.get(id);
  const { entry, blueprint, fixture } = await inherited.inspectPlacementSource(id, sourceVersion);
  assert.equal(hash(JSON.stringify(blueprint)), sourceVersion);
  const placement = fixture ? createPlacementContract(fixture.placement) : createHearthFixtureContract(blueprint, {
    sourceVersion, turns: 0, maxFoundationCells: blueprint.placements.filter(cell => cell.role === 'foundation').length * 4,
  });
  entries.set(id, { ...entry, placement, settlements: ['village'] });
  overlays.set(id, blueprint.placements.some(cell => cell.role === 'door') ? buildHearthsDoorSuccessor(blueprint) :
    { original: blueprint, staticPlacements: blueprint.placements, doors: [] });
}
const catalog = {
  get: id => entries.get(id),
  query: () => [...entries.values()],
  loadBlueprint(id, { settlement, version }) {
    const entry = entries.get(id);
    return entry?.sourceVersion === version && entry.settlements.includes(settlement) ? overlays.get(id).original : null;
  },
  planPlacement(id, { origin, turns }, ground) { return planBuildingPlacement(entries.get(id).placement, { origin, turns }, ground); },
};
let unavailableId, reservedSite = false;
const surveyOptions = { getWorld: () => world, regionX, regionZ,
  isGeographicallyEligible: entry => entry.canonicalId !== unavailableId, isReserved: () => reservedSite };
const denied = await surveySettlementBatched({ ...surveyOptions, catalog: inherited });
assert.equal(denied.state, 'insufficient-eligible-buildings');
assert.equal(denied.eligible, 0);

function clearingOptions(entry) {
  const { dimensions: [w, , d], orientations, setbacks } = entry.placement;
  const inset = setbacks * 2;
  const footprints = census.results.filter(({ width, depth }) => orientations.some(turn => turn % 2 ?
    width === d + inset && depth === w + inset : width === w + inset && depth === d + inset));
  const ranked = footprints.flatMap(({ clearings }) => clearings);
  // Lower mountain clearings meet the same road network more often than
  // equally flat shelves separated by terrain cliffs.
  if (mountain) ranked.sort((a, b) => a.max - b.max || (a.max - a.min) - (b.max - b.min));
  const centers = ranked.slice(0, 8).map(({ x, z, max }) => [x, max + 1, z]);
  return { centers, radius: 16, stride: 1, supportApproach: true };
}

function nativeEntrance(entry, candidate) {
  try {
    return probeNaturalHearthEntrance(world, overlays.get(entry.canonicalId), candidate, hearthsDoorCrossing);
  } catch (error) {
    if (error.message.startsWith('Manual 1/4 pre-save GPU chunk vertex budget exceeded:')) return false;
    throw error;
  }
}

// The two larger envelopes have few clearings. Select and protect those
// tentative natural plots before the smaller buildings search them.
const housePlots = new Map(), houseReservations = [];
const houseReserved = (x, z) => houseReservations.some(reserves => reserves(x, z));
const houses = [...entries.values()].filter(entry => entry.category === 'house');
const footprint = ({ dimensions: [w, , d] }) => w * d;
houses.sort((a, b) => footprint(b) - footprint(a));
for (const entry of houses) {
  const { candidate } = surveyHearthVillagePlot(world, site, entry.placement, planBuildingPlacement, {
    ...clearingOptions(entry), isReserved: houseReserved, acceptPlacement: candidate => nativeEntrance(entry, candidate),
  });
  assert.ok(candidate, 'No natural large-envelope clearing for ' + entry.canonicalId);
  housePlots.set(entry.canonicalId, candidate);
  houseReservations.push(hearthPlotReservation(candidate));
}
function overlapsHouse(candidate) {
  const { min: [x0, , z0], max: [x1, , z1] } = candidate.plan.bounds;
  for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) if (houseReserved(x, z)) return true;
  return candidate.approaches.some(route => route.some(([x, , z]) => houseReserved(x, z)));
}
const survey = await surveySettlementBatched({ ...surveyOptions, catalog,
  plotOptions(entry) {
    const house = housePlots.get(entry.canonicalId);
    return { ...clearingOptions(entry), acceptPlacement: candidate => house ?
      candidate.plan.origin.every((value, axis) => value === house.plan.origin[axis]) :
      !overlapsHouse(candidate) && nativeEntrance(entry, candidate) };
  },
});
assert.ok(survey.ok, JSON.stringify(survey));
assert.equal(survey.plots.length, 6);
assert.deepEqual(snapshot(), before);
let placement, paved;
const materialized = await replaySurveyedSettlement({ world, survey, catalog, priorSave,
  buildHearthsDoorSuccessor: blueprint => overlays.get(blueprint.id), hearthsDoorCrossing,
  nativeWriter: { withdrawEligibility() {
    unavailableId = survey.plots[0].entry.canonicalId;
    return () => { unavailableId = undefined; };
  } },
  capture: record => { placement = record; }, captureRoad: record => { paved = record; },
  retainNaturalApproaches: true, measureUpper: mountain,
});
reservedSite = true;
assert.deepEqual(survey.preparePlacement(), { ok: false, state: 'plot-reserved' });
reservedSite = false;
const marker = [450, 256, 450];
assert.equal(world.get(...marker), BLOCK.AIR);
assert.ok(world.set(...marker, BLOCK.STONE) && world.set(...marker, BLOCK.AIR));
assert.deepEqual(survey.preparePlacement(), { ok: false, state: 'stale-survey' });
assert.deepEqual(snapshot(), before);
materialized.placementSha256 = hash(placement);
materialized.entrances = materialized.buildings.map(({ id, exteriorWalk }, index) =>
  ({ id, anchor: survey.plots[index].candidate.plan.entrances[0], from: exteriorWalk.from }));
const scope = { site: site.id, seed, generator };
if (stagePath) await writeFile(stagePath, JSON.stringify({ placement, paved, layout: mountain ? 'natural-mountain-village' : 'natural-woodland' }), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, scope, ...(predecessor ? { predecessor } : {}),
  census: { sha256: hash(censusBytes), bounds: census.bounds, columns: census.columns },
  productionAdmissionRefused: true, reservedAndStalePlacementRefused: true,
  surveyedWithoutWitnessCoordinates: true,
  plotted: survey.plots.map(({ candidate: { plan } }) =>
    ({ id: plan.canonicalId, version: plan.sourceVersion, origin: plan.origin, turns: plan.turns })),
  linkLengths: survey.links.map(route => route.length), originalSnapshotPreserved: true, materialized }, null, 2));
