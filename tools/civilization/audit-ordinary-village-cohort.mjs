import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { buildHearthsDoorSuccessor, createBuildingCatalog } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { desertVillageHomes } from '../../assets/civilization/seed27206-v55-desert-village/residents.mjs';
import { WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR, WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR } from '../../src/environment-ground.mjs';
import { createBoundedBuildingSource } from '../../src/civilization/bounded-building-source.mjs';
import { prepareCombinedSettlementRoad } from '../../src/civilization/combined-settlement-region.mjs';
import { expandedDesertVillageHouseIds, inspectOrdinaryDesertVillageHomes,
  inspectSettlementHomes, ordinaryDesertVillageHomeTemplates } from '../../src/civilization/desert-village-residents.mjs';
import { openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { buildReviewedHearthOverlay } from '../../src/civilization/reviewed-hearth-overlay.mjs';
import { createCityPlotBudgetScreen, mountSettlementConstruction, prepareSettlementMaterializer } from '../../src/civilization/settlement-materializer.mjs';
import { inspectSettlementCatalogCapacity, originalSettlementBuildingCount } from '../../src/civilization/settlement-catalog-offer.mjs';
import { SettlementLayoutRefusal } from '../../src/civilization/settlement-fit.mjs';
import { surveySettlementBatched } from '../../src/civilization/settlement-survey.mjs';
import { civilizationBiomes, discoverProceduralSettlementSite, mayHaveSettlementBiome, settlementClassAtRegion, settlementRegionContains }
  from '../../src/civilization/site-discovery.mjs';
import { inspectSnowVillageWorkplaces } from '../../src/civilization/snow-village-workplaces.mjs';
import { createHearthRoofScreen } from '../../src/civilization/hearth-materializer.mjs';
import { createMountainV8CandidateWorld } from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { isCombinedSeedAdmissionRefusal } from '../../src/manual-biomes/profile-world.mjs';
import { worldSeedFromText } from '../../src/seeds.mjs';
import { loadRegionalVillageCandidates } from './regional-village-candidates.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';
import { verifyMountedCohortServices } from './mounted-cohort-services.mjs';
import { bindPendingTownCapture, createTownRoadDiagnosticCapture, openPendingTownCaptureContext } from './capture-town-road-diagnostic.mjs';
import { captureFunctionalApproaches } from './capture-functional-approaches.mjs';
import { createConnectedTownDraftCapture, publishExclusive } from './capture-connected-town-draft.mjs';
import { readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';

const [output, biome = 'desert', limitText = '2', cohortStartText = '0', populationFlag, ...flags] = process.argv.slice(2);
const limit = Number(limitText), cohortStart = Number(cohortStartText);
const useProduction = populationFlag === '--production';
const regionalCandidate = populationFlag === '--regional-candidate';
const expandHousing = populationFlag === '--housing-expansion';
const snowCandidate = populationFlag === '--snow-candidate';
const usesProductionCatalog = useProduction || regionalCandidate || snowCandidate;
const countFlag = flags.find(flag => flag.startsWith('--count='));
const classFlag = flags.find(flag => flag.startsWith('--class='));
const seedFlag = flags.find(flag => flag.startsWith('--seed='));
const regionFlag = flags.find(flag => flag.startsWith('--region='));
const generatorFlag = flags.find(flag => flag.startsWith('--generator='));
const requestedGenerator = generatorFlag?.slice('--generator='.length) ?? WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR;
const exactLayoutFlag = flags.find(flag => flag.startsWith('--exact-layout='));
const clearingFlag = flags.find(flag => flag.startsWith('--forest-clearing='));
const townSiteFlag = flags.find(flag => flag.startsWith('--town-site='));
const citySiteFlag = flags.find(flag => flag.startsWith('--city-site='));
const builderFlag = flags.find(flag => flag.startsWith('--builder='));
const innFlag = flags.find(flag => flag.startsWith('--inn-evidence='));
const stableFlag = flags.find(flag => flag.startsWith('--stable-evidence='));
const barnFlag = flags.find(flag => flag.startsWith('--barn-evidence='));
const bathFlag = flags.find(flag => flag.startsWith('--bath-evidence='));
const surveyForestDistricts = flags.includes('--forest-district-search');
const retryDisconnectedTownPlot = flags.includes('--town-disconnected-plot');
const populationBeforeInfill = flags.includes('--population-before-infill');
const retryCityResidentialReservations = flags.includes('--city-residential-reservations');
const surveyOuterCityHousing = flags.includes('--city-outer-housing');
const functionalFlag = flags.find(flag => flag.startsWith('--capture-functional-approaches='));
const functionalPath = functionalFlag?.slice('--capture-functional-approaches='.length);
const connectedDraftFlag = flags.find(flag => flag.startsWith('--capture-connected-town-draft='));
const connectedDraftPath = connectedDraftFlag?.slice('--capture-connected-town-draft='.length);
const pathKey = value => process.platform === 'win32' ? resolve(value).toLowerCase() : resolve(value);
const captureTownRoadFlag = flags.find(flag => flag.startsWith('--capture-town-road='));
const captureTownRoadPath = captureTownRoadFlag?.slice('--capture-town-road='.length);
const provenanceFlag = flags.find(flag => flag.startsWith('--pending-town-provenance='));
const provenanceInput = provenanceFlag?.match(/^--pending-town-provenance=(.+),([0-9a-f]{64})$/)?.slice(1);
const freshStockPrimary = useProduction && !regionalCandidate && !exactLayoutFlag && !townSiteFlag && !clearingFlag && !citySiteFlag;
const selectedSeed = seedFlag ? Number(seedFlag.match(/^--seed=(-?\d+)$/)?.[1]) : undefined;
const selectedRegion = regionFlag?.match(/^--region=(-?\d+),(-?\d+)$/)?.slice(1).map(Number);
const alternateFlag = clearingFlag ?? townSiteFlag ?? citySiteFlag;
const siteCandidate = alternateFlag ? Number(alternateFlag.match(/=(\d+)$/)?.[1]) : 0;
const classification = classFlag ? classFlag.slice('--class='.length) : 'village';
const targetCount = expandHousing ? 6 : Number(countFlag?.match(/^--count=(\d+)$/)?.[1] ?? 0);
const requirePopulation = populationFlag === '--population' || usesProductionCatalog || expandHousing;
const packageOnly = populationFlag === '--package-qualification';
const biomes = regionalCandidate ? ['temperate', 'mountain', 'enchanted-forest', 'snow'] : useProduction ? civilizationBiomes : ['desert', 'snow'];
assert.ok(output && biomes.includes(biome) && Number.isSafeInteger(limit) && limit > 0 && limit <= 8 &&
  Number.isSafeInteger(cohortStart) && cohortStart >= 0 && cohortStart <= 64 &&
  (populationFlag === undefined || useProduction || regionalCandidate || (snowCandidate ? biome === 'snow' : (requirePopulation || packageOnly) && biome === 'desert')) &&
  (!classFlag || useProduction && ['village', 'town', 'city'].includes(classification)) &&
  (countFlag === undefined || usesProductionCatalog && targetCount > 0) &&
  (seedFlag === undefined || usesProductionCatalog && selectedSeed === (selectedSeed | 0)) &&
  (!regionFlag || seedFlag && selectedRegion?.every(value => Number.isSafeInteger(value) && Math.abs(value) <= 1000000)) &&
  (!generatorFlag || seedFlag && regionFlag &&
    [WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR, WORLD_ASCENSION_ROTATED_STAIRS_GENERATOR].includes(requestedGenerator)) &&
  (!exactLayoutFlag || useProduction && classification === 'village' && generatorFlag && targetCount && limit === 1) &&
  (!clearingFlag || usesProductionCatalog && biome === 'enchanted-forest' && classification === 'village' &&
    selectedRegion && Number.isSafeInteger(siteCandidate) && siteCandidate > 0) &&
  (!townSiteFlag || !clearingFlag && !citySiteFlag && useProduction && biome === 'desert' && classification === 'town' &&
    selectedRegion && Number.isSafeInteger(siteCandidate) && siteCandidate > 0) &&
  (!citySiteFlag || !clearingFlag && !townSiteFlag && useProduction && biome === 'desert' && classification === 'city' &&
    selectedRegion && Number.isSafeInteger(siteCandidate) && siteCandidate > 0) &&
  Boolean(builderFlag) === regionalCandidate && Boolean(innFlag || stableFlag || bathFlag) === regionalCandidate &&
  (!barnFlag || regionalCandidate && biome === 'enchanted-forest') &&
  (!bathFlag || regionalCandidate && ['enchanted-forest', 'mountain'].includes(biome)) &&
  (!surveyForestDistricts || usesProductionCatalog && biome === 'enchanted-forest' && classification === 'village') &&
  (!retryDisconnectedTownPlot || useProduction && classification === 'town') &&
  (!populationBeforeInfill || useProduction && (classification === 'city' || surveyForestDistricts)) &&
  (!retryCityResidentialReservations || useProduction && classification === 'city' && !populationBeforeInfill) &&
  (!surveyOuterCityHousing || useProduction && classification === 'city') &&
  (!captureTownRoadFlag || captureTownRoadPath && resolve(captureTownRoadPath) !== resolve(output) && useProduction && classification === 'town' &&
    selectedRegion && generatorFlag && limit === 1) &&
  (!provenanceFlag || provenanceInput && captureTownRoadFlag && freshStockPrimary && biome === 'desert' && cohortStart === 0 && !countFlag && !retryDisconnectedTownPlot) &&
  (!connectedDraftFlag || connectedDraftPath?.endsWith('.connected-draft.json') &&
    useProduction && classification === 'town' && selectedRegion && generatorFlag && limit === 1 &&
    [output, captureTownRoadPath].filter(Boolean).every(path =>
      ![connectedDraftPath, connectedDraftPath + '.refusal.json'].map(pathKey).includes(pathKey(path)))) &&
  (!functionalFlag || functionalPath?.endsWith('.functional-approaches.json') && useProduction &&
    selectedRegion && generatorFlag && limit === 1 &&
    [output, output + '.1.stages.json', captureTownRoadPath, connectedDraftPath, connectedDraftPath && connectedDraftPath + '.refusal.json']
      .filter(Boolean).every(path => pathKey(path) !== pathKey(functionalPath))) &&
  flags.length === Number(Boolean(functionalFlag)) + Number(Boolean(connectedDraftFlag)) + Number(Boolean(provenanceFlag)) + Number(Boolean(captureTownRoadFlag)) + Number(Boolean(countFlag)) + Number(Boolean(classFlag)) + Number(Boolean(seedFlag)) + Number(Boolean(regionFlag)) +
    Number(Boolean(clearingFlag)) + Number(Boolean(townSiteFlag)) + Number(Boolean(citySiteFlag)) + Number(Boolean(builderFlag)) + Number(Boolean(innFlag)) +
    Number(Boolean(stableFlag)) + Number(Boolean(barnFlag)) + Number(Boolean(bathFlag)) +
    Number(Boolean(generatorFlag)) + Number(Boolean(exactLayoutFlag)) + Number(surveyForestDistricts) +
    Number(retryDisconnectedTownPlot) + Number(populationBeforeInfill) + Number(retryCityResidentialReservations) + Number(surveyOuterCityHousing));
const captureTownRoad = createTownRoadDiagnosticCapture(captureTownRoadPath);
const captureConnectedDraft = createConnectedTownDraftCapture(connectedDraftPath);
const head = 'adcdef7351e4c18a0129c50624cad4f7889e828b';
const tree = '37724a4ae58188243c8482dc97f36ba1cdc39b37';
const assets = new URL('../../assets/civilization/', import.meta.url);
const sha = value => createHash('sha256').update(value).digest('hex');
const exactLayoutBytes = exactLayoutFlag && await readFile(exactLayoutFlag.slice('--exact-layout='.length));
const exactLayout = exactLayoutBytes && JSON.parse(exactLayoutBytes);
const retainedPoses = exactLayout && new Map(exactLayout.plots.map(plot => [plot.canonicalId, plot]));
let sourceImage;
if (exactLayout) {
  const expectedSite = 'civ:surface-v1:' + [selectedSeed, ...selectedRegion].join(':');
  assert.deepEqual([exactLayout.site, exactLayout.plots.length, retainedPoses.size],
    [expectedSite, targetCount, targetCount]);
  for (const { origin, turns, sourceVersion } of retainedPoses.values())
    assert.ok(origin.length === 3 && origin.every(Number.isSafeInteger) && [0, 1, 2, 3].includes(turns) &&
      /^[a-f0-9]{64}$/.test(sourceVersion));
  if (exactLayout.sourceStage) {
    const { path, sha256 } = exactLayout.sourceStage;
    const stageBytes = await readFile(path);
    assert.equal(sha(stageBytes), sha256);
    const record = (path.endsWith('.gz') ? gunzipSync(stageBytes) : stageBytes).toString();
    const scope = villagePlacementStageScope(record);
    assert.deepEqual(scope, { site: expectedSite, seed: selectedSeed, generator: requestedGenerator });
    sourceImage = openVillagePlacementStage(record, scope).stage.before;
  }
}
const mediumHouses = new Set(expandedDesertVillageHouseIds);
const homeTemplates = expandHousing || useProduction ? ordinaryDesertVillageHomeTemplates : desertVillageHomes;
const candidateCapacity = entry => homeTemplates.filter(home => home.house === entry.canonicalId &&
  home.sourceVersion === entry.sourceVersion && entry.placement.orientations.includes(home.turns)).length;
if (expandHousing) assert.equal(homeTemplates.length - desertVillageHomes.length, 6);
const tiles = biome === 'desert' ? [
  ['seed27051-desert-village'],
  ['negative1247-v55-eastern-desert-town', ['bathhouse', 'greenhouse', 'inn', 'tavern']],
  ['negative1247-v55-western-desert-town', expandHousing ? ['farm-barn', 'house'] : ['farm-barn']],
] : snowCandidate ? [['seed38612-v55-snow', ['farm-barn', 'stable', 'bathhouse']]] : [
  ['seed180-snow'], ['seed30231-v55-icehook', ['house']], ['seed38612-v55-snow', ['house']],
];
const sources = new Map(), admissions = new Map(), overlays = new Map(), witnesses = [];
let ledger, geometryReads = 0, effectiveApprovalBytes, connectedDraftPackedApprovalsSha256;
const production = usesProductionCatalog ? await openOrdinaryDesertProduction({
  assets: new URL('http://localhost/assets/civilization/'),
  async fetcher(url) {
    const asset = new URL(url).pathname.replace('/assets/civilization/', '');
    if (/\/[a-f0-9]{64}\.json\.gz$/.test(asset)) geometryReads++;
    const payload = await readFile(new URL(asset, assets));
    if (connectedDraftFlag && asset === 'ordinary-desert-production/production-approvals.json.gz')
      connectedDraftPackedApprovalsSha256 = sha(payload);
    if ((provenanceFlag || functionalFlag) && asset === 'ordinary-desert-production/production-approvals.json.gz')
      effectiveApprovalBytes = gunzipSync(payload,{maxOutputLength:4_000_000});
    return new Response(payload);
  },
}) : null;
const provenance = provenanceInput && await openPendingTownCaptureContext({manifestPath:provenanceInput[0],
  manifestSha256:provenanceInput[1],effectiveApprovalBytes,expectedBuilderTree:tree,
  pins:(await import('../../assets/civilization/ordinary-desert-production/catalog-pins.mjs')).pins});
if (provenance) {
  const { scope, target } = provenance;
  assert.deepEqual(scope,{site:'civ:surface-v1:' + [selectedSeed,...selectedRegion].join(':'),seed:selectedSeed,generator:requestedGenerator});
  const entry=production.catalog.get(target.canonicalId);
  assert.ok(entry?.sourceVersion===target.sourceVersion && entry.biome==='desert' &&
    entry.settlements.includes('town') && sha(JSON.stringify(entry.placement))===target.placementContractSha256,
  'Actual stock loader did not expose the exact pending source');
}
const capacity = usesProductionCatalog && inspectSettlementCatalogCapacity({ ...production, biome, classification });
if (countFlag) assert.ok(capacity.byCount.some(row => row.count === targetCount), 'Building count is outside the original class range');
if (useProduction && (classification === 'village' ? !production.villageBiomes.includes(biome) :
    !capacity.byCount.some(row => row.state === 'ready-for-terrain-survey'))) {
  const report = { biome, ...(classFlag ? { classification, capacity } : {}), state: 'catalog-capabilities-pending',
    geometryReads, offered: capacity.qualifiedVersions, requiredRolesStillMissing: capacity.missingRoles, rows: [], refusedSeeds: [] };
  await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(report));
  process.exit(0);
}
for (const [directory, roles] of useProduction || regionalCandidate ? [] : tiles) {
  const asset = new URL(directory + '/', assets);
  const { review } = await import(new URL('review.mjs', asset));
  const read = name => readFile(new URL(name + '.gz', asset)).then(gunzipSync);
  const [indexBytes, packetBytes] = await Promise.all([read('catalog.json'), read('approvals.json')]);
  assert.deepEqual([indexBytes.length, sha(indexBytes), packetBytes.length, sha(packetBytes)],
    [review.indexBytes, review.indexSha256, review.approvalBytes, review.approvalSha256]);
  const index = JSON.parse(indexBytes), packet = JSON.parse(packetBytes);
  assert.deepEqual([index.geometry.builderHead, index.geometry.builderTree, packet.builderHead], [head, tree, head]);
  assert.deepEqual(packet.scope, review.scope);
  ledger ??= index.ledger;
  assert.deepEqual(index.ledger, ledger);
  const load = createBoundedBuildingSource(index.geometry, {
    expectedBuilderHead: head,
    async readBytes(name) { geometryReads++; return read(name); },
  });
  for (const admission of packet.admissions) {
    const { canonicalId, sourceVersion } = admission;
    const [, role] = canonicalId.split(':');
    if (roles && !roles.includes(role) || admissions.has(canonicalId)) continue;
    if (roles && role === 'house' && expandHousing && !mediumHouses.has(canonicalId)) continue;
    const source = index.sources.find(row => row.canonicalId === canonicalId);
    assert.equal(source?.version, sourceVersion);
    const record = index.geometry.records.find(item => item.canonicalId === canonicalId);
    assert.equal(record?.version, sourceVersion);
    sources.set(canonicalId, { source, load, record, directory });
    // A site-specific approval supplies original geometry and a tested pose
    // to this native comparison. It does not authorize a production entry.
    admissions.set(canonicalId, { ...admission, settlements: ['village'],
      receipts: { ...admission.receipts, approval: 'isolated-planner-rehearsal-only' } });
    overlays.set(canonicalId, review);
    witnesses.push({ canonicalId, sourceVersion, originalScope: review.scope, packet: review.approvalSha256,
      orientations: admission.placement.orientations });
  }
}
assert.equal(production?.catalog.query({}).length ?? ledger.rows.length, 3030);
if (snowCandidate) assert.equal(admissions.size, 3);
const scopedCatalog = useProduction || regionalCandidate ? null : createBuildingCatalog(ledger, { sources: [...sources.values()].map(({ source }) => source),
  admissions: [...admissions.values()], loadSource: source => sources.get(source.canonicalId).load(source) });
const regional = regionalCandidate ? await loadRegionalVillageCandidates({ builder: builderFlag.slice('--builder='.length), biome,
  innPath: innFlag?.slice('--inn-evidence='.length), stablePath: stableFlag?.slice('--stable-evidence='.length),
  barnPath: barnFlag?.slice('--barn-evidence='.length), bathPath: bathFlag?.slice('--bath-evidence='.length),
  onGeometryRead() { geometryReads++; } }) : null;
const catalog = useProduction ? production.catalog : regional ? overlayCandidateCatalog(regional.catalog, production.catalog, regional.versions) :
  snowCandidate ? overlayCandidateCatalog(scopedCatalog, production.catalog, admissions) : scopedCatalog;

function overlayCandidateCatalog(scoped, approved, candidates) {
  const sourceOf = id => candidates.has(id) ? scoped : approved;
  return {
    get: id => sourceOf(id).get(id),
    query(options) {
      const reviewed = new Map(scoped.query(options).filter(row => candidates.has(row.canonicalId)).map(row => [row.canonicalId, row]));
      const rows = new Map(approved.query(options).map(row => [row.canonicalId, row]));
      for (const [id, row] of reviewed) rows.set(id, row);
      return [...rows.values()];
    },
    inspectPlacementSource: (id, ...args) => sourceOf(id).inspectPlacementSource(id, ...args),
    loadBlueprint: (id, ...args) => sourceOf(id).loadBlueprint(id, ...args),
    planPlacement: (id, ...args) => sourceOf(id).planPlacement(id, ...args),
  };
}
assert.equal(geometryReads, 0);
for (const [canonicalId, admission] of admissions) {
  const inspected = await catalog.inspectPlacementSource(canonicalId, admission.sourceVersion);
  assert.equal(inspected?.entry.sourceVersion, admission.sourceVersion);
}
assert.equal(geometryReads, admissions.size);
if (packageOnly) {
  await mkdir(output);
  const index = Buffer.from(JSON.stringify({ schema: 'mythwrought.bounded-builder-catalog.v1', ledger,
    geometry: { schema: 'mythwrought.bounded-builder-source.v1', builderHead: head, builderTree: tree,
      records: [...sources.values()].map(row => row.record) }, sources: [...sources.values()].map(row => row.source) }));
  const qualification = Buffer.from(JSON.stringify({ schema: 'mythwrought.ordinary-village-qualification.v1',
    builderHead: head, indexSha256: sha(index), admissions: [...admissions.values()] }));
  const metadata = {
    builderHead: head, indexBytes: index.length, indexSha256: sha(index),
    qualificationBytes: qualification.length, qualificationSha256: sha(qualification),
    geometry: Object.fromEntries([...sources.values()].map(row => [row.source.version, row.directory])),
    overlays: Object.fromEntries([...overlays].map(([id, review]) => [id, {
      doorOverlays: review.doorOverlays, fixtureOverlays: review.fixtureOverlays,
    }])),
  };
  await Promise.all([
    writeFile(resolve(output, 'catalog.json.gz'), gzipSync(index), { flag: 'wx' }),
    writeFile(resolve(output, 'qualification-admissions.json.gz'), gzipSync(qualification), { flag: 'wx' }),
    writeFile(resolve(output, 'catalog-pins.mjs'), 'export const pins = ' + JSON.stringify(metadata, null, 2) + ';\n', { flag: 'wx' }),
  ]);
  console.log(JSON.stringify({ scope: 'private installed qualification input', offered: sources.size, geometryReads,
    indexSha256: metadata.indexSha256, qualificationSha256: metadata.qualificationSha256 }));
  process.exit(0);
}
const buildingOverlay = blueprint => {
  const entry = catalog.get(blueprint.id);
  if (regional?.versions.has(blueprint.id))
    return buildReviewedHearthOverlay(blueprint, entry.sourceVersion, regional.overlays.get(blueprint.id) ?? {}, buildHearthsDoorSuccessor);
  return usesProductionCatalog && !admissions.has(blueprint.id) ? production.buildHearthsDoorSuccessor(blueprint) :
    buildReviewedHearthOverlay(blueprint, entry.sourceVersion, overlays.get(blueprint.id), buildHearthsDoorSuccessor);
};
const offsets = selectedRegion ? [selectedRegion] : [];
const regionRadius = targetCount || selectedSeed !== undefined ? 7 : 3;
if (!selectedRegion) {
  for (let z = -regionRadius; z <= regionRadius; z++) for (let x = -regionRadius; x <= regionRadius; x++) offsets.push([x, z]);
}
offsets.sort(([x, z], [a, b]) => Math.hypot(x, z) - Math.hypot(a, b) || z - b || x - a);
const rows = [], refusedSeeds = [];
const siteSurvey = { classAndBiome: 0, terrainRefusals: 0, suitable: 0 };
const villagePrimaryRefusals = [];
let omittedVillagePrimaryRefusals = 0;
const started = performance.now();
const seeds = selectedSeed === undefined ? Array.from({ length: 6 }, (_, offset) =>
  worldSeedFromText('civilization-production-village-cohort:' + (cohortStart + offset))) : [selectedSeed];
for (const seed of seeds) {
  if (rows.length >= limit) break;
  const bytes = new Map();
  const storage = { get length() { return bytes.size; }, key: index => [...bytes.keys()][index] ?? null,
    getItem: key => bytes.get(key) ?? null, setItem: (key, value) => bytes.set(key, value),
    removeItem: key => bytes.delete(key) };
  let opened;
  try {
    if (sourceImage) {
      const original = storageForVillageImage(seed, sourceImage);
      for (let index = 0; index < original.length; index++) {
        const key = original.key(index);
        storage.setItem(key, original.getItem(key));
      }
      opened = openM2World(storage, planM2WorldChoice(String(seed)));
      assert.equal(opened.source, 'primary');
    } else {
      opened = await createMountainV8CandidateWorld(String(seed), { confirmed: true,
        generator: requestedGenerator, storage,
        factory: { databases: async () => [], open() { throw Error('Native survey has no databases'); } },
        locks: { request: (name, { mode }, run) => run({ name, mode }) },
        allowSurveyedFrontierFallback: true, allowRotatedStairFallback: true });
    }
  } catch (error) {
    if (!isCombinedSeedAdmissionRefusal(error)) throw error;
    assert.equal(bytes.size, 0);
    refusedSeeds.push({ seed, reason: error.message });
    continue;
  }
  const { world } = opened, generator = world.base.generationProfile.generator;
  if (generatorFlag) assert.equal(generator, requestedGenerator, 'Explicit native settlement replay requires the exact generator');
  const allowCompactPack1 = useProduction || regionalCandidate;
  mountSettlementConstruction(world, storage, { allowCompactPack1 });
  const initial = [...bytes];
  const before = JSON.stringify(world.save());
  const priorPack2 = JSON.stringify(world.pack2Snapshot());
  for (const [regionX, regionZ] of offsets) {
    if (rows.length >= limit) break;
    if (settlementClassAtRegion(seed, regionX, regionZ) !== classification ||
        !mayHaveSettlementBiome(seed, regionX, regionZ, biome, false)) continue;
    siteSurvey.classAndBiome++;
    const originalBuildingCount = originalSettlementBuildingCount({ id: `civ:surface-v1:${seed}:${regionX}:${regionZ}`, classification });
    if (targetCount && originalBuildingCount !== targetCount) continue;
    // A Forest primary can refuse while a stock alternate still succeeds.
    const site = discoverProceduralSettlementSite(world, regionX, regionZ, siteCandidate, classification === 'village'
      ? refusal => {
        if (villagePrimaryRefusals.length < 32) villagePrimaryRefusals.push(refusal);
        else omittedVillagePrimaryRefusals++;
      }
      : undefined);
    if (!site || site.biome !== biome) {
      siteSurvey.terrainRefusals++;
      continue;
    }
    siteSurvey.suitable++;
    const since = performance.now();
    console.log(JSON.stringify({ stage: 'surveying', seed, generator, site: site.id, center: site.center, originalBuildingCount }));
    const checks = new Map(), refusedLayouts = {}, roads = [];
    let surveyedPoses = 0, indexedRejections = 0, bestPlotCount = 0, nextProgress = since + 60_000;
    const screenPoses = regionalCandidate || useProduction && (biome !== 'desert' || classification !== 'village');
    const plotBudget = classification === 'city' ? createCityPlotBudgetScreen(catalog, buildingOverlay, { allowCompactPack1 }) :
      screenPoses ? createHearthRoofScreen(catalog, buildingOverlay) : null;
    const withinRegion = (x, z) => settlementRegionContains(regionX, regionZ, x, z);
    function retainedPlotOptions(entry) {
      const { origin, turns } = retainedPoses.get(entry.canonicalId);
      const [width, , depth] = entry.placement.dimensions;
      const [w, d] = turns % 2 ? [depth, width] : [width, depth];
      const [x, y, z] = origin;
      return { centers: [[x + Math.floor(w / 2), y, z + Math.floor(d / 2)]], radius: 1, stride: 1,
        supportApproach: true, detourApproach: true,
        acceptPlacement: ({ plan }) => plan.turns === turns && plan.origin.every((coordinate, axis) => coordinate === origin[axis]) };
    }
    let draft, homes, verifiedServices, strongestRefusedLayout;
    const survey = await surveySettlementBatched({ getWorld: () => world, regionX, regionZ, siteCandidate, catalog,
      requireFunctionalComposition: true, preserveBuildingCount: true, retryObstructedLayouts: !retainedPoses,
      preserveOasisAccess: true, isGeographicallyEligible: entry => entry.biome === biome &&
        (!retainedPoses || retainedPoses.get(entry.canonicalId)?.sourceVersion === entry.sourceVersion),
      ...(retainedPoses && { plotOptions: retainedPlotOptions, isReserved: (x, z) => !withinRegion(x, z) }),
      ...(requirePopulation ? { residentCapacity: production?.residentCapacity ?? candidateCapacity } : {}),
      rankVillageFoundations: true, rankExactVillageFoundations: screenPoses || snowCandidate, rankTownFoundations: useProduction,
      rankCityFoundations: useProduction,
      surveyForestDistricts, retryDisconnectedTownPlot, populationBeforeInfill, surveyOuterCityHousing,
      retryCityResidentialReservations: retryCityResidentialReservations || useProduction && classification === 'city' && !populationBeforeInfill,
      ...(plotBudget ? { verifyPlot: plotBudget.verifyPlot, screenPlotPose: plotBudget.screenPose ?? plotBudget.verifyPose } : {}),
      ...(selectedRegion ? { onRoadSurvey(road) {
        roads.push(road);
        if (classification !== 'village') console.log(JSON.stringify({ stage: 'road progress', site: site.id,
          plots: road.endpoints.length, connected: road.connected.length, complete: road.complete, checkedPairs: road.checks.length }));
      } } : {}),
      onLayoutRefusal(layout) {
        if (!strongestRefusedLayout || layout.plots.length > strongestRefusedLayout.plots.length ||
            layout.plots.length === strongestRefusedLayout.plots.length && layout.residents > strongestRefusedLayout.residents)
          strongestRefusedLayout = layout;
      },
      onPlotSurvey({ canonicalId, slot, selectedCount, placed, centers, attempts, refusals, indexedRefusals = 0, screenedPoseRefusals = 0 }) {
        const total = checks.get(canonicalId) ?? { searches: 0, centers: 0, attempts: 0, refusals: {} };
        total.searches++;
        total.attempts += attempts;
        surveyedPoses += attempts;
        indexedRejections += indexedRefusals;
        if (placed) {
          total.fits = (total.fits ?? 0) + 1;
          bestPlotCount = Math.max(bestPlotCount, slot + 1);
        }
        if (indexedRefusals) total.indexedRefusals = (total.indexedRefusals ?? 0) + indexedRefusals;
        if (screenedPoseRefusals) total.screenedPoseRefusals = (total.screenedPoseRefusals ?? 0) + screenedPoseRefusals;
        total.centers += centers;
        for (const [reason, count] of Object.entries(refusals)) total.refusals[reason] = (total.refusals[reason] ?? 0) + count;
        checks.set(canonicalId, total);
        if (classification !== 'village' && performance.now() >= nextProgress) {
          const now = performance.now();
          console.log(JSON.stringify({ stage: 'placement progress', site: site.id, versions: checks.size, surveyedPoses,
            indexedRejections, bestPlotCount, selectedCount, latestVersion: canonicalId, latestRefusals: total.refusals,
            milliseconds: Math.round(now - since) }));
          nextProgress = now + 60_000;
        }
      },
    }, { ...(classification === 'town' ? { posesPerBatch: 32 } : {}),
      ...(plotBudget ? { preparePlot: plotBudget.preparePlot } : {}), async verifyLayout(proposal) {
      const connectedDraft = captureConnectedDraft?.begin(() => ({
        scope: { site: site.id, seed, generator },
        beforeSha256: sha(JSON.stringify(readVillagePlacementSave(storage, seed,
          { includePack3: true, includeConstructionFence: true }))),
        catalog: { packedApprovalsSha256: connectedDraftPackedApprovalsSha256, effectiveApprovalsSha256: effectiveApprovalBytes && sha(effectiveApprovalBytes),
          pendingContextManifestSha256: provenance ? provenanceInput[1] : undefined },
        proposal,
      }));
      function refused(result) {
        captureConnectedDraft?.refuse(connectedDraft, result);
        refusedLayouts[result.state] = (refusedLayouts[result.state] ?? 0) + 1;
        if (selectedRegion && classification !== 'village') console.log(JSON.stringify({ stage: 'native draft refused', site: site.id,
          state: result.state, reason: result.reason, sectionKey: result.sectionKey, missing: result.missing, beds: result.beds }));
        return { ...result, retry: true };
      }
      try {
        const materializer = await prepareSettlementMaterializer({ world, survey: proposal, catalog,
          buildHearthsDoorSuccessor: buildingOverlay });
        const placement = materializer.stage(storage);
        if (!placement.ok) return refused(placement);
        const road = prepareCombinedSettlementRoad({ ...placement, survey: proposal, verifyNavigation: true, allowCompactPack1,
          ...(retainedPoses && { isReserved: (x, z) => !withinRegion(x, z) }) });
        if (!road.ok) return refused(road);
        if (classification === 'city' && selectedRegion) {
          const pavingSha256 = sha(road.record);
          const evidence = { placement: placement.record, paving: road.record,
            approaches: proposal.plots.map(({ candidate }) => candidate.approaches[0]), streets: proposal.links };
          await writeFile(output + '.paved-' + pavingSha256 + '.json.gz', gzipSync(JSON.stringify(evidence)), { flag: 'wx' }).catch(error => {
            if (error.code !== 'EEXIST') throw error;
          });
          console.log(JSON.stringify({ stage: 'native City construction and roads verified', site: site.id, pavingSha256 }));
        }
        if (requirePopulation) {
          const { stage } = openVillagePlacementStage(road.record, placement.scope);
          assert.ok(stage?.road.length);
          const reopenedStorage = storageForVillageImage(seed, stage.staged);
          const reopened = openM2World(reopenedStorage, planM2WorldChoice(String(seed)));
          assert.equal(reopened.source, 'primary');
          mountSettlementConstruction(reopened.world, reopenedStorage, { includePack3: Object.hasOwn(stage.staged, 'pack3'),
            allowCompactPack1 });
          const useProductionServices = (useProduction && production.acceptsSite(site)) || (classification === 'village' && regionalCandidate);
          let mountedServices;
          if (useProductionServices) {
            const { homes: verifiedHomes, ...services } = await verifyMountedCohortServices(production,
              reopened.world, site, stage, proposal.plots);
            homes = verifiedHomes;
            mountedServices = services;
          } else {
            homes = production ? inspectSettlementHomes(reopened.world, site.id, stage.plots, production.homeTemplates, biome) :
              inspectOrdinaryDesertVillageHomes(reopened.world, site.id, stage.plots, homeTemplates);
          }
          const minimumResidents = capacity?.minimumResidents ?? 8;
          if (homes.length < minimumResidents) return refused({ ok: false, state: 'incomplete-mounted-residence', beds: homes.length, minimumResidents });
          if (mountedServices) {
            verifiedServices = mountedServices;
            if (captureTownRoad && (!provenance || mountedServices.ok)) {
              let evidence;
              if (provenance) {
                const native = openVillagePlacementStage(placement.record,placement.scope).stage;
                assert.deepEqual([...bytes],initial,'Native survey mutated the fresh storage before capture');
                const pristineBefore = readVillagePlacementSave(storage,seed,{includePack3:Object.hasOwn(native.before,'pack3'),
                  includeConstructionFence:Object.hasOwn(native.before,'constructionFence')});
                evidence = bindPendingTownCapture(provenance,{scope:placement.scope, stage:native, surveyed:proposal.plots, pristineBefore,
                  selection:{production:useProduction,fresh:!sourceImage&&!retainedPoses,primary:siteCandidate===0,regional:regionalCandidate},
                  placement:placement.record,paving:road.record});
              }
              if (!provenance || evidence) await captureTownRoad({ scope: placement.scope, placement: placement.record, paving: road.record,
                reopened, storage: reopenedStorage, services: mountedServices, provenance:evidence });
            }
            if (!verifiedServices.ok) return refused({ ...verifiedServices, state: 'incomplete-mounted-services' });
          } else if (snowCandidate && inspectSnowVillageWorkplaces(reopened.world, stage.plots).length !== 2) {
            return refused({ ok: false, state: 'incomplete-mounted-snow-workplaces' });
          }
        }
        draft = { placement: placement.record, paving: road.record };
        return { ok: true };
      } catch (error) {
        if (!(error instanceof SettlementLayoutRefusal)) throw error;
        return refused({ ok: false, state: 'construction-layout-refused', reason: error.message,
          ...(error.sectionKey ? { sectionKey: error.sectionKey } : {}) });
      }
    } });
    const state = survey.ok ? (classification === 'village' || verifiedServices?.ok ? 'native-draft' : 'native-layout-service-bindings-pending') : survey.state;
    const row = { seed, generator, site, state, originalBuildingCount, nativeMilliseconds: Math.round(performance.now() - since),
      checkedPlacements: Object.fromEntries(checks), refusedLayouts, ...(selectedRegion ? { roads } : {}),
      ...(strongestRefusedLayout && { strongestRefusedLayout }), ...(survey.ok ? {
        plots: survey.plots.map(({ candidate }) => candidate.plan), roadLengths: survey.links.map(link => link.length),
        travel: {
          approaches: survey.plots.map(({ candidate }) => ({ canonicalId: candidate.plan.canonicalId,
            sourceVersion: candidate.plan.sourceVersion, positions: candidate.approaches[0] })),
          streets: survey.links,
        },
        placementSha256: sha(draft.placement), pavingSha256: sha(draft.paving),
        ...(verifiedServices && { verifiedServices }),
        ...(requirePopulation ? { verifiedHomes: homes.map(({ id, house, bed, route }) => ({ id, house, bed, positions: route.length })) } : {}),
      } : { reason: survey.reason ?? null, plotsFound: survey.plotsFound ?? null, beds: survey.beds ?? null,
        ...(survey.eligible === undefined ? {} : { eligible: survey.eligible }),
        ...(survey.selectedCount === undefined ? {} : { selectedCount: survey.selectedCount }),
        ...(survey.missing === undefined ? {} : { missing: survey.missing }) }) };
    rows.push(row);
    console.log(JSON.stringify({ stage: 'finished', seed, site: site.id, state: row.state, milliseconds: row.nativeMilliseconds,
      plots: row.plots?.length ?? row.plotsFound, originalBuildingCount, reason: row.reason }));
    if (survey.ok) {
      await writeFile(output + '.' + rows.length + '.stages.json', JSON.stringify(draft), { flag: 'wx' });
      if (functionalPath) {
        const captured = captureFunctionalApproaches({survey,draft,beforeStorage:storage,scope:{site:site.id,seed,generator},
          catalog,catalogSha256: effectiveApprovalBytes && sha(effectiveApprovalBytes),allowCompactPack1,
          mode: exactLayout ? 'exact-approved-input-replay' : 'fresh-stock'});
        if (captured.ok) {
          const text=JSON.stringify(captured.evidence) + '\n';
          assert.ok(Buffer.byteLength(text)<=8_388_608,'Functional approaches diagnostic exceeds 8 MiB');
          publishExclusive(functionalPath,text);
        } else console.error('Functional approaches not captured:',JSON.stringify(captured));
      }
    }
  }
  assert.equal(JSON.stringify(world.save()), before);
  assert.equal(JSON.stringify(world.pack2Snapshot()), priorPack2);
  assert.deepEqual([...bytes], initial);
}
await writeFile(output, JSON.stringify({
  scope: populationBeforeInfill ? 'Native population-before-infill layout diagnostic' :
    retryCityResidentialReservations ? 'Native city residential reservations layout diagnostic' :
    exactLayout ? 'Native exact original retained-pose Village rehearsal' :
      useProduction ? 'Native production catalog cohort' : 'Source-bound native feasibility diagnostic without production admissions',
  requirePopulation, ...(targetCount ? { originalBuildingCount: targetCount, regionRadius } : {}),
  ...(exactLayout && { exactLayoutSha256: sha(exactLayoutBytes), ...(sourceImage && { sourceWorldStage: exactLayout.sourceStage }) }),
  ...(clearingFlag ? { forestClearing: siteCandidate } : {}),
  ...(surveyForestDistricts ? { forestDistrictSearch: true } : {}),
  ...(surveyOuterCityHousing ? { outerCityHousingSearch: true } : {}),
  ...(retryDisconnectedTownPlot ? { targetedRoadRewind: true } : {}),
  ...(townSiteFlag ? { townSiteCandidate: siteCandidate } : {}),
  ...(expandHousing ? { diagnosticHousingCandidates: [...mediumHouses] } : {}),
  biome, ...(classFlag ? { classification } : {}), builderHead: head, builderTree: tree, preservedIdentities: catalog.query({}).length,
  ...(regional ? { diagnosticServiceCandidates: [...regional.versions] } : {}),
  qualifiedVersions: production?.qualifiedVersions ?? 0,
  offered: witnesses, geometryReads, milliseconds: Math.round(performance.now() - started), siteSurvey,
  ...(classification === 'village' && { villagePrimaryRefusals, omittedVillagePrimaryRefusals }),
  rows, refusedSeeds }, null, 2) + '\n', { flag: 'wx' });
