import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR } from '../../src/environment-ground.mjs';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { rankExactVillageFoundationCenters, scanVillageBearingTerrain, screenIndexedFoundation } from '../../src/civilization/settlement-foundation-centers.mjs';
import { mountSettlementConstruction, prepareSettlementMaterializer } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { scanHearthPlot } from '../../src/civilization/village-plot.mjs';
import { createMountainV8CandidateWorld } from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { prepareOriginalInstitution, verifyOriginalInstitution } from './original-institution-placement.mjs';
import { authenticatePinnedBlueprint, openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { inspectSavedVillageStage, probeNaturalHearthEntrance, verifyMountedHearthAccess } from './village-plot-replay.mjs';

const [builder, output, seedText, regionText, generator = WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR, ...extra] = process.argv.slice(2);
const seed = Number(seedText), region = regionText?.split(',').map(Number);
assert.ok(builder && output && seedText && seed === (seed | 0) && region?.length === 2 && region.every(Number.isSafeInteger) && !extra.length);
const began = performance.now(), sha = value => createHash('sha256').update(value).digest('hex');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-12/', import.meta.url);
const read = name => readFile(new URL(name, evidence)).then(JSON.parse);
const load = path => import(pathToFileURL(resolve(builder, path)));
const [{ builderHead, builderTree, git, inherited, sources }, { createPlacementContract, planBuildingPlacement }, { hearthsDoorCrossing },
  intake, workday] = await Promise.all([openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
  read('v567-desert-schoolhouse-intake.json'), read('v567-desert-schoolhouse-native-workday.json')]);

const values = new Map();
const storage = { get length() { return values.size; }, key: index => [...values.keys()][index] ?? null,
  getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
const { world } = await createMountainV8CandidateWorld(seedText, { confirmed: true, storage,
  generator,
  factory: { databases: async () => [], open() { throw Error('Native school survey is read-only'); } },
  locks: { request: (name, { mode }, run) => run({ name, mode }) },
  allowSurveyedFrontierFallback: true, allowRotatedStairFallback: true });
const site = discoverProceduralSettlementSite(world, ...region);
assert.ok(site?.classification === 'city' && site.biome === 'desert');
mountSettlementConstruction(world, storage, { allowCompactPack1: true });
const before = JSON.stringify([world.save(), world.pack2Snapshot(), [...values]]);

const { canonicalId, sourceVersion, turns } = intake.plot;
const source = sources.get(canonicalId);
assert.deepEqual([intake.builderHead, workday.id, workday.sourceVersion], [builderHead, canonicalId, sourceVersion]);
assert.equal(git('rev-parse', builderHead + ':' + source.sourcePath), source.sourceBlob);
const blueprint = await inherited.inspectBlueprint(canonicalId, sourceVersion);
assert.equal(authenticatePinnedBlueprint(blueprint, source), sourceVersion);
const institution = prepareOriginalInstitution(blueprint, sourceVersion, createPlacementContract);
const { overlay } = institution;
const contract = createPlacementContract({ ...institution.contract, orientations: [turns] });
const bearing = (x, z) => readSettlementPlotBearing(world, x, z, site.biome);
const index = scanVillageBearingTerrain(world, site, bearing, () => true);
let step = index.next();
while (!step.done) step = index.next();
const terrain = step.value;
const centers = rankExactVillageFoundationCenters(site, contract, terrain, () => false);
const attempts = [], promising = [], known = new Set();
for (const group of [centers.slice(0, 8), centers.slice(8)]) {
  const scan = scanHearthPlot(world, site, contract, planBuildingPlacement, 'city', { centers: group, radius: 8, stride: 1,
    screenFoundation: (x, z, turns) => screenIndexedFoundation(terrain, contract, x, z, turns),
    tradeApproach: true, acceptPlacement(candidate) {
      const key = candidate.plan.origin.join(',');
      if (known.has(key)) return 'already-attempted';
      known.add(key);
      if (!probeNaturalHearthEntrance(world, overlay, candidate, hearthsDoorCrossing)) return 'original-entrance';
      promising.push(candidate);
      return promising.length === 4;
    } });
  step = scan.next();
  while (!step.done) step = scan.next();
  const { refusals, attempts: poses, indexedRefusals = 0 } = step.value;
  attempts.push({ centers: group.length, poses, indexedRefusals, refusals });
  if (promising.length === 4) break;
}

const local = workday.route.map(point => point.map((coordinate, axis) => coordinate - intake.plot.origin[axis]));
assert.ok(turns === 0 && workday.outbound.ok && workday.returning.ok && workday.groundedClassroomVisit);
const worker = ELDERWOOD_WORKERS.find(({ id }) => id === 'aw:root-archivist').species;
const refusals = [];
let accepted;
for (const candidate of promising) {
  const { plan } = candidate;
  try {
    const writer = await prepareSettlementMaterializer({ world, survey: { site, plots: [{ candidate }], isCurrent: () => true },
      catalog: { loadBlueprint: (id, { settlement, version }) => id === canonicalId && settlement === 'city' && version === sourceVersion ? blueprint : null } });
    const mounted = writer.stage(storage);
    if (!mounted.ok) throw Error(mounted.state);
    const placed = housePositions(overlay, plan);
    const route = local.map(placed.playerAt);
    const native = await inspectSavedVillageStage(mounted.record, cold => {
      const access = verifyMountedHearthAccess(cold, overlay, plan, candidate.approaches[0], hearthsDoorCrossing);
      const interiors = verifyOriginalInstitution(cold, blueprint, institution, plan, hearthsDoorCrossing);
      const query = createWorldQuery(createM7MobCollisionReader(cold), { resident: () => true });
      const outbound = walkResidentRoute(query, route, seed, worker);
      const returning = walkResidentRoute(query, route.toReversed(), seed, worker);
      assert.ok(outbound.ok && returning.ok, JSON.stringify({ outbound, returning }));
      return { access, ...interiors, workday: { outbound, returning } };
    });
    await writeFile(output + '.stage.json', mounted.record, { flag: 'wx' });
    accepted = { origin: plan.origin, turns: plan.turns, foundationCells: plan.foundationCells, approach: candidate.approaches[0],
      stageSha256: sha(mounted.record), native, originalWorkdayRoute: route };
    break;
  } catch (error) {
    refusals.push({ origin: plan.origin, name: error.name, reason: error.message });
  }
}
assert.equal(JSON.stringify([world.save(), world.pack2Snapshot(), [...values]]), before);
await writeFile(output, JSON.stringify({ builderHead, builderTree, site, generator: world.base.generationProfile.generator,
  canonicalId, sourceVersion, geometryReads: 1, attempts, accepted, refusals, saveUnchanged: true,
  productionQualified: false, milliseconds: Math.round(performance.now() - began) }, null, 2) + '\n', { flag: 'wx' });
