import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { surveySettlement, surveySettlementBatched } from '../../src/civilization/settlement-survey.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { scanHearthPlot } from '../../src/civilization/village-plot.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR, WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR,
  WORLD_ASCENSION_GENERATED_SPORE_GENERATOR, WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR, WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR }
  from '../../src/environment-ground.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { nativeHearthOverlay } from './native-hearth-overlay.mjs';
import { createNativeHearthSurvey } from './native-hearth-survey.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { openPavedSettlementSource, probeNaturalHearthEntrance, probeNaturalTradeEntrance,
  replaySurveyedOasisAccess, replaySurveyedSettlement } from './village-plot-replay.mjs';

const [builder, completedFixture, ...flags] = process.argv.slice(2);
const stageFlag = flags.find(flag => flag.startsWith('--native-stage='));
const stagePath = stageFlag?.slice('--native-stage='.length);
const leased = flags.includes('--leased-write');
const paved = flags.includes('--paved-road');
const natural = flags.includes('--natural-layout');
const batched = flags.includes('--batched-search');
const schedulerFlag = flags.find(flag => flag.startsWith('--host-scheduler='));
const scheduler = schedulerFlag?.slice('--host-scheduler='.length);
const useGeneratedIntake = completedFixture === '--generated-desert-intake';
const useExtendedDungeon = flags.includes('--extended-dungeon');
const useSporeProfile = flags.includes('--generated-spore-profile');
const useRootProfile = flags.includes('--generated-root-profile');
const useCurrentAlpha = flags.includes('--current-alpha');
const useAlternateProfile = useExtendedDungeon || useSporeProfile || useRootProfile || useCurrentAlpha;
const generatedSeedFlag = flags.find(flag => flag.startsWith('--generated-seed='));
const requestedSeed = generatedSeedFlag?.slice('--generated-seed='.length);
const generatedSeed = useCurrentAlpha ? Number(requestedSeed ?? 27206) :
  useSporeProfile || useRootProfile ? 27193 : useExtendedDungeon ? 27070 : 27051;
const generatedProfile = useCurrentAlpha ? WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR :
  useRootProfile ? WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR :
  useSporeProfile ? WORLD_ASCENSION_GENERATED_SPORE_GENERATOR :
    useExtendedDungeon ? WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR : WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR;
const generatedRegionFlag = flags.find(flag => flag.startsWith('--generated-region='));
const generatedRegion = generatedRegionFlag?.slice('--generated-region='.length);
const oasisSource = useGeneratedIntake || flags.includes('--oasis-source');
const preserveOasisAccess = flags.includes('--preserve-oasis-access');
const townSource = flags.includes('--town-source');
const useTownIntake = completedFixture === '--archived-town-intake';
const snowSource = flags.includes('--snow-source');
const useSnowIntake = completedFixture === '--archived-snow-intake';
const useGeneratedSnow = useAlternateProfile && useSnowIntake;
const woodlandSource = flags.includes('--woodland-source');
const brookmereSource = completedFixture === '--archived-brookmere';
const predecessorFlag = flags.find(flag => flag.startsWith('--after-paving='));
const predecessorPath = predecessorFlag?.slice('--after-paving='.length);
const naturalSnow = snowSource && natural;
const snowPlotScout = flags.includes('--snow-plot-scout');
const snowRoofScout = snowPlotScout || flags.includes('--snow-roof-scout');
const snowFoundationFirst = flags.includes('--snow-foundation-first');
const snowRoadDetour = flags.includes('--snow-road-detour');
const snowScoutCategoryFlag = flags.find(flag => flag.startsWith('--snow-scout-category='));
const snowScoutCategory = snowScoutCategoryFlag?.slice('--snow-scout-category='.length);
const snowGreenhouseFirst = flags.includes('--snow-greenhouse-first');
const quadrantFlag = flags.find(flag => flag.startsWith('--snow-quadrant='));
const quadrant = quadrantFlag?.slice('--snow-quadrant='.length);
const barnQuadrantFlag = flags.find(flag => flag.startsWith('--snow-barn-quadrant='));
const barnQuadrant = barnQuadrantFlag?.slice('--snow-barn-quadrant='.length);
const snowSurveyOptions = { detourApproach: snowRoadDetour, barnQuadrant };
const retainNaturalApproaches = flags.includes('--retain-natural-approaches');
assert.ok(builder && completedFixture && (!stageFlag || stagePath) && (!leased || stagePath) && (!paved || stagePath) &&
  (!useTownIntake || townSource) && (!useSnowIntake || snowSource) &&
  (!useAlternateProfile || useGeneratedIntake || useGeneratedSnow && natural && (predecessorPath || useCurrentAlpha)) &&
  (!generatedSeedFlag || useCurrentAlpha && /^-?\d+$/.test(requestedSeed) && (generatedSeed | 0) === generatedSeed) &&
  (!useCurrentAlpha || useGeneratedIntake || useGeneratedSnow) && [useExtendedDungeon, useSporeProfile, useRootProfile, useCurrentAlpha].filter(Boolean).length <= 1 &&
  (useGeneratedIntake || useGeneratedSnow ? /^-?(?:[0-9]|1[0-2]),-?(?:[0-9]|1[0-2])$/.test(generatedRegion ?? '') &&
    !preserveOasisAccess : !generatedRegionFlag) &&
  (!retainNaturalApproaches || paved) &&
  (!predecessorFlag || predecessorPath && (brookmereSource || useGeneratedSnow) && (paved || snowRoofScout)) &&
  (!snowRoofScout || useGeneratedSnow && !stageFlag && !batched && !(snowPlotScout && flags.includes('--snow-roof-scout'))) &&
  (!snowFoundationFirst || snowPlotScout) &&
  (!snowRoadDetour || useGeneratedSnow && naturalSnow) &&
  (!snowScoutCategoryFlag || snowPlotScout && ['greenhouse', 'tavern', 'house', 'farm-barn'].includes(snowScoutCategory)) &&
  (!barnQuadrantFlag || useGeneratedSnow && naturalSnow && !snowRoofScout && ['se', 'sw', 'ne', 'nw'].includes(barnQuadrant)) &&
  (!snowGreenhouseFirst || useGeneratedSnow && !snowRoofScout) &&
  (!(oasisSource || townSource) || natural) && (!preserveOasisAccess || oasisSource) &&
  (!(woodlandSource || brookmereSource) || !natural) &&
  (naturalSnow ? ['se', 'sw', 'ne', 'nw'].includes(quadrant) : !quadrantFlag) &&
  [oasisSource, townSource, snowSource, woodlandSource, brookmereSource].filter(Boolean).length <= 1 &&
  (!schedulerFlag || batched && ['default', 'timer'].includes(scheduler)) &&
  new Set(flags).size === flags.length && flags.every(flag => flag === stageFlag || flag === schedulerFlag || flag === quadrantFlag || flag === barnQuadrantFlag || flag === predecessorFlag || flag === generatedRegionFlag || flag === generatedSeedFlag || flag === snowScoutCategoryFlag ||
    ['--leased-write', '--paved-road', '--natural-layout', '--batched-search', '--oasis-source', '--town-source',
      '--retain-natural-approaches', '--snow-source', '--woodland-source', '--preserve-oasis-access', '--extended-dungeon',
      '--generated-spore-profile', '--generated-root-profile', '--current-alpha', '--snow-roof-scout', '--snow-plot-scout',
      '--snow-greenhouse-first', '--snow-foundation-first', '--snow-road-detour'].includes(flag)),
  'Pass pinned Builder and an exact cohort stage, --archived-town-intake with --town-source, --archived-snow-intake with --snow-source, ' +
    'or --generated-desert-intake --generated-region=X,Z with --natural-layout. Use --extended-dungeon for v48, --generated-spore-profile for v51, --generated-root-profile for v52, or --current-alpha for v55. ' +
    'Use --current-alpha with --generated-seed=SEED for a verified v55 world. Use --snow-source for the six original Snow sources, ' +
    'with --natural-layout --snow-quadrant=se|sw|ne|nw for a bounded terrain-only search, or --woodland-source for the six forest parcels. ' +
    'Use --after-paving=PATH with --paved-road for archived Brookmere or a generated Snow intake, ' +
    'Use --snow-roof-scout for a read-only Snow roof and glazing survey or --snow-plot-scout to add exact native clearance and entrances. ' +
    'Use --snow-greenhouse-first to reserve a qualified greenhouse pose before the other Snow plots. ' +
    'Use --snow-foundation-first with --snow-plot-scout to screen original natural support before geometry and entrances. ' +
    'Use --snow-road-detour to check a supported detour in the original five-cell approach. ' +
    'Use --snow-barn-quadrant=se|sw|ne|nw to search a separate terrain corridor for the original barn.');
const parse = async path => JSON.parse(await readFile(path, 'utf8'));
const load = path => import(pathToFileURL(resolve(builder, path)));
let sourceEvidence = 'v292-shared-second-residence-native.json';
if (oasisSource) sourceEvidence = 'civ-v45-oasis-six-native.json';
if (townSource) sourceEvidence = 'civ-v45-seed19-desert-town-east-residence-native.json';
if (woodlandSource) sourceEvidence = 'v318-woodland-pocket-services-native.json';
if (snowSource) sourceEvidence = 'v315-snow-greenhouse-native.json';
const classification = townSource ? 'town' : 'village';
const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const intakeName = useTownIntake ? 'civ-v45-seed19-desert-town-admission.json' : useSnowIntake ? 'v316-snow-village-admission.json' :
  brookmereSource ? 'v292-three-settlements-services-native.json' :
  useGeneratedIntake ? 'v294-natural-oasis-village-native.json' : null;
const [{ builderHead, inherited, readSourceBlob }, fixtureBundle, sourceProof, { createPlacementContract, planBuildingPlacement }] =
  await Promise.all([openPinnedBuilderSources(builder), parse(intakeName ? new URL(intakeName, archive) : completedFixture),
    parse(new URL(sourceEvidence, archive)),
  load('src/building-pool/unified/placement.mjs')]);
let scope, originalPlots;
const generatedScope = () => ({ seed: generatedSeed, generator: generatedProfile,
  site: 'civ:surface-v1:' + generatedSeed + ':' + generatedRegion.replace(',', ':') });
if (useGeneratedIntake) {
  scope = generatedScope();
  assert.equal(fixtureBundle.builderHead, builderHead);
  assert.equal(fixtureBundle.productionAdmissionRefused, true);
  originalPlots = fixtureBundle.plotted.map(({ id, version, origin, turns }) =>
    ({ canonicalId: id, sourceVersion: version, origin, turns }));
  assert.equal(new Set(originalPlots.map(plot => plot.canonicalId)).size, 6);
} else if (useTownIntake) {
  scope = fixtureBundle.scope;
  const { seed, generator, site } = sourceProof;
  assert.deepEqual(scope, { seed, generator, site });
  assert.equal(fixtureBundle.builderHead, builderHead);
  assert.equal(fixtureBundle.placementSha256, sourceProof.replay.stage.sha256);
  assert.equal(fixtureBundle.exactBuilderNativeVersions, 12);
  assert.equal(fixtureBundle.exactBuilderVisualVersions, 12);
  assert.equal(fixtureBundle.townAdmissions, 0);
  originalPlots = fixtureBundle.buildings;
  assert.equal(new Set(originalPlots.map(plot => plot.canonicalId)).size, 12);
} else if (useSnowIntake) {
  const signedNative = await parse(new URL('v316-snow-terrain-corridor-native.json', archive));
  scope = fixtureBundle.scope;
  assert.deepEqual(scope, signedNative.scope);
  assert.equal(fixtureBundle.builderHead, builderHead);
  assert.equal(fixtureBundle.placementSha256, signedNative.materialized.placementSha256);
  assert.equal(fixtureBundle.exactTerrainPlacementEvidence, 6);
  assert.equal(fixtureBundle.exactLiveVisualEvidence, 6);
  assert.equal(fixtureBundle.existingVillageAdmissions, 0);
  originalPlots = fixtureBundle.buildings;
  assert.deepEqual(originalPlots.map(({ canonicalId: id, sourceVersion: version, origin, turns }) => ({ id, version, origin, turns })),
    signedNative.plotted);
  if (useGeneratedSnow) scope = generatedScope();
} else if (brookmereSource) {
  const { sourceHead, seed, generator, site, contracts, road } = fixtureBundle;
  assert.equal(sourceHead, builderHead);
  scope = { seed, generator, site };
  const houses = [[3427, 7, -1057], [3385, 7, -1061]];
  const residences = await Promise.all(['first', 'second'].map(async (order, index) => {
    const { builderHead: head, site, seed, generator, canonicalId, sourceVersion, origin } =
      await parse(new URL('v292-shared-' + order + '-residence-native.json', archive));
    assert.equal(head, builderHead);
    assert.deepEqual({ site, seed, generator }, scope);
    return { canonicalId, sourceVersion, origin, turns: index === 0 ? 0 : 3 };
  }));
  originalPlots = [
    ...contracts.map(([canonicalId, sourceVersion], index) => ({ canonicalId, sourceVersion, origin: houses[index], turns: 0 })),
    ...[road.service, road.extension].map(({ canonicalId, sourceVersion, origin, turns }) => ({ canonicalId, sourceVersion, origin, turns })),
    ...residences,
  ];
} else {
  const record = woodlandSource ? fixtureBundle.extensions.at(-1) : snowSource ? fixtureBundle.extension.record : fixtureBundle.record;
  assert.equal(createHash('sha256').update(record).digest('hex'), sourceProof.replay.stage.sha256);
  scope = villagePlacementStageScope(record);
  originalPlots = openVillagePlacementStage(record, scope).stage.plots;
}
const { seed, generator } = scope;
const [regionX, regionZ] = scope.site.split(':').slice(-2).map(Number);
const { world, priorSave, predecessor } = predecessorPath ? await openPavedSettlementSource(predecessorPath, scope) :
  { world: new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator))) };
const before = { base: world.save(), pack2: world.pack2Snapshot() };
let unavailableId, siteReserved = false;
const options = { getWorld: () => world, regionX, regionZ,
  isGeographicallyEligible: entry => entry.canonicalId !== unavailableId, isReserved: () => siteReserved };
const gate = surveySettlement({ ...options, catalog: inherited });
assert.equal(gate.state, 'insufficient-eligible-buildings');
assert.equal(gate.eligible, 0);
assert.equal(gate.site.id, scope.site);
assert.equal(gate.preparePlacement, undefined);

// Reuse exact pinned geometry contracts and proven local poses in a
// disposable offers fixture. Catalog production approval remains separate.
const known = new Map(originalPlots.map(plot => [plot.canonicalId, plot]));
const offered = [], blueprints = new Map(), expectedTradePositions = new Map();
const hearthContract = snowSource || woodlandSource ? (await load('tools/building-pool/fixture-placement-contracts.mjs')).createHearthFixtureContract : null;
for (const plot of originalPlots) {
  const { entry, fixture, blueprint } = await inherited.inspectPlacementSource(plot.canonicalId, plot.sourceVersion);
  assert.equal(createHash('sha256').update(JSON.stringify(blueprint)).digest('hex'), plot.sourceVersion);
  const compactWoodland = woodlandSource && entry.allocation === 'roadmap-1b';
  if (!snowSource && !compactWoodland) assert.equal(fixture.qualification, 'provisional');
  const placement = snowSource || compactWoodland ? hearthContract(blueprint, { sourceVersion: plot.sourceVersion, turns: plot.turns,
    maxFoundationCells: blueprint.placements.filter(cell => cell.role === 'foundation').length * 4 }) :
    createPlacementContract(fixture.placement);
  offered.push({ ...entry, settlements: [classification], placement });
  blueprints.set(plot.canonicalId, blueprint);
  if (!snowSource && (!woodlandSource || entry.canonicalId.startsWith('r2:')) && entry.category !== 'house') {
    const bytes = readSourceBlob('docs/building-pool/unified/' + fixture.testedSite.evidence);
    assert.equal(createHash('sha256').update(bytes).digest('hex'), fixture.testedSite.evidenceSha256);
    const { replay } = JSON.parse(bytes).rows.find(row => row.canonicalId === plot.canonicalId);
    assert.equal(replay.snapshotDigest ?? replay.snapshotSha256, fixture.testedSite.snapshotSha256);
    if (replay.navigation) expectedTradePositions.set(plot.canonicalId, replay.navigation.reachedPositions);
  }
}
const entries = new Map(offered.map(entry => [entry.canonicalId, entry]));
let snowSurvey;
const fixtureCatalog = {
  get: id => entries.get(id),
  query: ({ biome }) => offered.filter(entry => entry.biome === biome),
  loadBlueprint(id, { settlement, version }) {
    const entry = entries.get(id);
    return entry?.sourceVersion === version && entry.settlements.includes(settlement) ? blueprints.get(id) : null;
  },
  planPlacement(id, request, terrain) {
    const entry = entries.get(id);
    assert.equal(request.version, entry.sourceVersion);
    assert.equal(request.settlement, classification);
    if ((useSporeProfile || useRootProfile || useCurrentAlpha) && naturalSnow) {
      if (!snowSurvey.roofFits(id, request)) return { ok: false, reason: 'roof-alignment-budget' };
      if (!snowSurvey.manual14Fits(id, request)) return { ok: false, reason: 'glazing-alignment-budget' };
    }
    return planBuildingPlacement(entry.placement, { origin: request.origin, turns: request.turns }, terrain);
  },
};
const plotOptions = entry => {
  const original = known.get(entry.canonicalId);
  const [w, , d] = entry.placement.dimensions;
  const [x, y, z] = original.origin;
  const [width, depth] = original.turns % 2 ? [d, w] : [w, d];
  return {
    centers: [[x + Math.floor(width / 2), y, z + Math.floor(depth / 2)]], radius: 2, stride: 2,
    tradeApproach: woodlandSource ? entry.canonicalId.startsWith('r2:') : !snowSource && entry.category !== 'house',
    supportApproach: woodlandSource ? entry.canonicalId.startsWith('r1:') || entry.category === 'theater' :
      snowSource || brookmereSource && entry.category === 'house' || entry.canonicalId === sourceProof.canonicalId,
    acceptPlacement: ({ plan }) => plan.turns === original.turns && plan.origin.every((value, axis) => value === original.origin[axis]),
  };
};
let buildDoorOverlay, hearthsDoorCrossing, traceTradeNavigation, snowOverlays;
if (stagePath || naturalSnow || useCurrentAlpha) {
  const [hearths, navigation, regionalRepairs, snowBuilder, cottageProof] = await Promise.all([
    load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
    stagePath || useCurrentAlpha ? load('tools/building-pool/trace-trade-navigation.mjs') : null,
    townSource ? load('src/building-pool/unified/regional-service-furnishing-repairs.mjs') : null,
    snowSource ? load('src/building-pool/roadmap-1a/m1-physical-sources.mjs') : null,
    snowSource ? parse(new URL('../../docs/developer-checkpoints/evidence/2026-12-04/v311-snow-cottage-native.json', import.meta.url)) : null,
  ]);
  const { buildHearthsDoorSuccessor } = hearths;
  hearthsDoorCrossing = hearths.hearthsDoorCrossing;
  traceTradeNavigation = navigation?.traceTradeNavigation;
  if (snowSource) {
    snowOverlays = new Map([...blueprints.values()].map(blueprint => [blueprint.id, nativeHearthOverlay(blueprint,
      { buildHearthsDoorSuccessor, auditM1PhysicalSources: snowBuilder.auditM1PhysicalSources,
        mount: blueprint.id === cottageProof.canonicalId ? cottageProof.mount : undefined }).overlay]));
    buildDoorOverlay = blueprint => snowOverlays.get(blueprint.id);
    if (naturalSnow) snowSurvey = createNativeHearthSurvey(world, snowOverlays, hearthsDoorCrossing, quadrant,
      snowSurveyOptions);
  } else {
    buildDoorOverlay = blueprint => {
      if (woodlandSource && !blueprint.placements.some(cell => cell.role === 'door'))
        return { original: blueprint, staticPlacements: blueprint.placements, doors: [] };
      if (blueprint.id !== 'r1:stable:desert:medium:001') return buildHearthsDoorSuccessor(blueprint);
      const overlay = regionalRepairs.buildOchreshadeFurnishingRepairOverlay();
      assert.deepEqual(overlay.original, blueprint);
      return overlay;
    };
  }
}
if (snowRoofScout) {
  const site = discoverSettlementSite(world, regionX, regionZ);
  const bottlenecks = snowScoutCategory ? [snowScoutCategory] : ['greenhouse', 'tavern', 'house'];
  const roofs = [];
  const always = () => true;
  for (const category of bottlenecks) {
    const entry = offered.find(entry => entry.category === category);
    assert.ok(entry, 'The original Snow cohort is missing ' + category);
    const poses = [], walked = [];
    let naturalBearingCandidates = 0, roofCompatible = 0, meshCompatible = 0, nativeEntranceRefusals = 0, foundationCompatible = 0;
    const builderRefusals = {}, foundationRefusals = {};
    const scan = scanHearthPlot(world, site, entry.placement, (contract, pose, terrain) => {
      naturalBearingCandidates++;
      if (snowFoundationFirst) {
        // The original planner checks the native contacts before expensive volume and route reads.
        // A surviving pose must still pass the complete original planner below.
        const screened = planBuildingPlacement(contract, pose, { surfaceAt: terrain.surfaceAt,
          isClear: always, canUseEntrance: always, canConnectRoad: always });
        if (!screened.ok) {
          foundationRefusals[screened.reason] = (foundationRefusals[screened.reason] ?? 0) + 1;
          return screened;
        }
        foundationCompatible++;
      }
      if (snowSurvey.roofFits(entry.canonicalId, pose)) {
        roofCompatible++;
        if (snowSurvey.manual14Fits(entry.canonicalId, pose)) {
          meshCompatible++;
          if (poses.length < 8) poses.push(pose);
          if (snowPlotScout) {
            const plan = planBuildingPlacement(contract, pose, terrain);
            if (!plan.ok) builderRefusals[plan.reason] = (builderRefusals[plan.reason] ?? 0) + 1;
            return plan;
          }
        }
      }
      return { ok: false, reason: 'read-only-scout' };
    }, classification, {
      ...snowSurvey.plotOptions(entry, site),
      acceptPlacement(candidate) {
        if (candidate.approaches[0]?.length &&
            probeNaturalHearthEntrance(world, snowOverlays.get(entry.canonicalId), candidate, hearthsDoorCrossing)) {
          const { origin, turns } = candidate.plan;
          walked.push({ origin, turns, approach: candidate.approaches[0] });
        } else nativeEntranceRefusals++;
        return walked.length === 3;
      },
    });
    let progress = scan.next();
    while (!progress.done) progress = scan.next();
    roofs.push({ canonicalId: entry.canonicalId, sourceVersion: entry.sourceVersion, tested: progress.value.attempts,
      naturalBearingCandidates, roofCompatible, meshCompatible, samplePoses: poses,
      ...(snowFoundationFirst ? { foundationCompatible, foundationRefusals } : {}),
      ...(snowPlotScout ? { builderRefusals, nativeEntranceRefusals, nativeWalkedPoses: walked,
        completedSearch: walked.length < 3 } : {}) });
    // A corridor without a native greenhouse, tavern or cottage cannot host
    // the original cohort. Skip the later checks once one of them fails.
    if (snowPlotScout && !walked.length) break;
  }
  assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, before);
  // The native planner still has to check clearance, foundation fills, entrances,
  // combined fixture budgets and road access. This branch creates no placement.
  await new Promise((resolve, reject) => process.stdout.write(JSON.stringify({ scope, quadrant, site, roofs, readOnly: true }, null, 2) + '\n',
    error => error ? reject(error) : resolve()));
  process.exit(0);
}
// The native survey can allocate the large original glazing footprint before
// the smaller buildings reserve nearby terrain or share its physical sections.
const snowPlotPriority = { greenhouse: 3, tavern: 2, house: 1 };
const entranceRefusals = new Map();
const verifyNativeEntrance = (entry, candidate) => {
  const { canonicalId } = entry;
  const blueprint = blueprints.get(canonicalId);
  const remember = reason => {
    const prior = entranceRefusals.get(canonicalId);
    entranceRefusals.set(canonicalId, { count: (prior?.count ?? 0) + 1,
      first: prior?.first ?? { origin: candidate.plan.origin, turns: candidate.plan.turns, reason } });
  };
  if (Array.isArray(blueprint.placements) && Array.isArray(blueprint.walkable))
    return probeNaturalHearthEntrance(world, buildDoorOverlay(blueprint), candidate, hearthsDoorCrossing, remember);
  return probeNaturalTradeEntrance(world, { blueprint, traceTradeNavigation,
    expectedNavigation: expectedTradePositions.get(canonicalId) }, candidate, remember);
};
const surveyOptions = { ...options, catalog: fixtureCatalog, preserveOasisAccess,
  ...(useCurrentAlpha ? { verifyPlot: verifyNativeEntrance } : {}),
  ...(snowGreenhouseFirst ? { plotPriority: entry => snowPlotPriority[entry.category] ?? 0 } : {}),
  ...(naturalSnow ? { plotOptions: snowSurvey.plotOptions } : natural ? {} : { plotOptions }) };
let yields = 0;
let routeSearchYields = 0, routeWalkYields = 0;
const timer = () => new Promise(resolve => setTimeout(resolve, 0));
const immediate = () => new Promise(resolve => setImmediate(resolve));
const reschedule = scheduler === 'timer' ? timer : immediate;
const customHost = { async yieldToHost(phase) {
  yields++;
  if (phase === 'route-search') routeSearchYields++;
  if (phase === 'route-walk') routeWalkYields++;
  await reschedule();
} };
const started = performance.now();
const result = batched ? await surveySettlementBatched(surveyOptions, scheduler === 'default' ? undefined : customHost) :
  surveySettlement(surveyOptions);
const elapsedMs = Math.round(performance.now() - started);
assert.equal(result.ok, true, JSON.stringify(naturalSnow ? { ...result, survey: snowSurvey.evidence() } :
  useCurrentAlpha ? { ...result, entranceRefusals: Object.fromEntries(entranceRefusals) } : result));
assert.equal(result.site.id, scope.site);
assert.equal(result.plots.length, townSource ? 12 : 6);
assert.equal(result.links.length, result.plots.length - 1);
if (preserveOasisAccess) assert.equal(result.oasisAccess?.route.length, 64);
assert.ok(result.isCurrent());
assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, before);

let materialized;
if (stagePath) {
  let packed, pavedRecord;
  const nativeWriter = leased ? { withdrawEligibility() {
    unavailableId = result.plots[0].entry.canonicalId;
    return () => { unavailableId = undefined; };
  } } : null;
  materialized = await replaySurveyedSettlement({ world, survey: result, catalog: fixtureCatalog,
    buildHearthsDoorSuccessor: buildDoorOverlay, hearthsDoorCrossing, traceTradeNavigation, expectedTradePositions,
    nativeWriter, priorSave, retainNaturalApproaches, measureUpper: brookmereSource, capture: value => { packed = value; },
    captureRoad: paved ? value => { pavedRecord = value; } : null });
  assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, before);
  materialized.entrances = materialized.buildings.map((building, index) => ({
    id: building.id, anchor: result.plots[index].candidate.plan.entrances[0],
    from: building.exteriorWalk?.from ?? building.exterior[0].from,
  }));
  if (oasisSource && !useGeneratedIntake) {
    const expectedWater = sourceProof.replay.water;
    materialized.oasis = await replaySurveyedOasisAccess({ placement: packed, paved: pavedRecord }, result,
      expectedWater.fishingSource.source.cell);
    assert.equal(materialized.oasis.waterSha256, expectedWater.waterSha256);
  }
  const bundle = { placement: packed, ...(pavedRecord ? { paved: pavedRecord } : {}) };
  if (natural) bundle.layout = 'natural-districts';
  if (oasisSource && !useGeneratedIntake) bundle.layout = 'natural-oasis';
  if (useGeneratedIntake) bundle.layout = 'generated-desert-village';
  if (townSource) bundle.layout = retainNaturalApproaches ? 'natural-town-paved' : 'natural-town';
  if (woodlandSource) bundle.layout = 'woodland-village';
  if (snowSource) bundle.layout = naturalSnow ? 'natural-snow-village' : 'snow-village';
  if (brookmereSource) bundle.layout = 'natural-brookmere';
  await writeFile(stagePath, JSON.stringify(bundle), { flag: 'wx' });
  materialized.disposableSaveOnly = true;
  materialized.placementSha256 = createHash('sha256').update(packed).digest('hex');
  materialized.placementBytes = Buffer.byteLength(packed);
}
if (leased) {
  siteReserved = true;
  assert.deepEqual(result.preparePlacement(), { ok: false, state: 'plot-reserved' });
  siteReserved = false;
  materialized.leasedWrite.newSiteReservationRefused = true;
}
const marker = [450, 256, 450];
assert.equal(world.get(...marker), BLOCK.AIR);
function editAndRestore() {
  assert.ok(world.set(...marker, BLOCK.STONE));
  assert.ok(world.set(...marker, BLOCK.AIR));
}
if (batched) {
  if (scheduler !== 'default') assert.ok(yields > result.links.length);
  const revokedOptions = naturalSnow ? { ...surveyOptions,
    plotOptions: createNativeHearthSurvey(world, snowOverlays, hearthsDoorCrossing, quadrant, snowSurveyOptions).plotOptions } : surveyOptions;
  const revoked = await surveySettlementBatched(revokedOptions, { posesPerBatch: 1, async yieldToHost() {
    await new Promise(resolve => setImmediate(resolve));
    editAndRestore();
  } });
  assert.deepEqual(revoked, { ok: false, state: 'stale-world' });
} else {
  editAndRestore();
}
assert.equal(result.isCurrent(), false);
if (leased) {
  assert.deepEqual(result.preparePlacement(), { ok: false, state: 'stale-survey' });
  materialized.leasedWrite.revertedTerrainEditRefused = true;
}
assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, before);
console.log(JSON.stringify({ builderHead, scope, productionAdmissionRefused: true, ...(predecessor ? { predecessor } : {}),
  ...(natural ? { center: result.site.center, surveyedWithoutWitnessCoordinates: true } : {}),
  ...(naturalSnow ? { snowSurvey: snowSurvey.evidence() } : {}),
  ...(useCurrentAlpha ? { nativeEntrancePreflight: { refusedPoses: Object.fromEntries(entranceRefusals) } } : {}),
  ...(result.oasisAccess ? { oasisSurvey: { sourceCells: result.oasisAccess.sourceCells,
    approachPositions: result.oasisAccess.route.length, shore: result.oasisAccess.shore } } : {}),
  ...(batched ? { batchedSearch: { ...(scheduler ? { scheduler, elapsedMs } : {}),
    ...(scheduler === 'default' ? {} : { hostYields: yields, routeSearchYields, routeWalkYields }),
    sourceEditDuringYieldRefused: true } } : {}),
  plotted: result.plots.map(({ candidate }) => ({ id: candidate.plan.canonicalId,
    version: candidate.plan.sourceVersion, origin: candidate.plan.origin, turns: candidate.plan.turns })),
  linkLengths: result.links.map(link => link.length), originalSnapshotPreserved: true,
  revertedTerrainEditInvalidatedSurvey: true, written: false, ...(materialized ? { materialized } : {}) }, null, 2));
