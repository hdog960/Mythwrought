import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { MANUAL14_MAX_CELLS } from '../../src/builder-assets/manual14-layer.mjs';
import { Manual14ChunkBudgetExceeded } from '../../src/builder-assets/manual14-mesh.mjs';
import { Pack3UncertifiedRotation, resolveAuthoredPack3Asset, resolvePack3BuilderAsset } from '../../src/builder-assets/pack3.mjs';
import { Pack3ChunkBudgetExceeded } from '../../src/builder-assets/pack3-runtime.mjs';
import { inspectSettlementHomes } from '../../src/civilization/desert-village-residents.mjs';
import { inspectDesertVillageWorkplaces } from '../../src/civilization/desert-village-workplaces.mjs';
import { validateHearthManual14Budget, validateHearthRoofBudget } from '../../src/civilization/hearth-materializer.mjs';
import { isOriginalInstitutionBlueprint } from '../../src/civilization/original-institution.mjs';
import { openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { representedSettlementFunctions } from '../../src/civilization/settlement-catalog-offer.mjs';
import { rankExactVillageFoundationCenters, scanVillageBearingTerrain, screenIndexedFoundation } from '../../src/civilization/settlement-foundation-centers.mjs';
import { isOriginalModuleBlueprint, mountSettlementConstruction, originalModuleStaticPlacements, prepareSettlementMaterializer } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing } from '../../src/civilization/site-discovery.mjs';
import { readOriginalTradeRouteTargets, tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { hasWalkableSettlementEntrance } from '../../src/civilization/village-connection.mjs';
import { scanHearthPlot } from '../../src/civilization/village-plot.mjs';
import { createMountainV8CandidateWorld } from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { CHUNK_SIZE, collides } from '../../src/voxel.mjs';
import { runtimeSectionForY } from '../../src/world-height.mjs';
import { prepareOriginalInstitution, verifyOriginalInstitution } from './original-institution-placement.mjs';
import { originalModulePlacement, verifyOriginalModuleNavigation } from './original-module-placement.mjs';
import { verifyAuthoredServiceWorkday } from './original-service-workday.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';

const [builder, output, seedText, generator, regionText, ...selection] = process.argv.slice(2);
const directoryOption = selection.find(value => value.startsWith('--geometry-directory='));
const geometryDirectory = directoryOption?.slice('--geometry-directory='.length);
const orientationOption = selection.find(value => value.startsWith('--turn='));
const requestedTurn = orientationOption === undefined ? undefined : Number(orientationOption.slice('--turn='.length));
const ids = selection.filter(value => value !== directoryOption && value !== orientationOption);
const seed = Number(seedText), region = regionText?.split(',').map(Number);
assert.ok(builder && output && generator && /^-?\d+$/.test(seedText ?? '') && seed === (seed | 0) &&
  region?.length === 2 && region.every(Number.isSafeInteger) && ids.length > 0 && ids.length <= 8 && new Set(ids).size === ids.length &&
  (!directoryOption || geometryDirectory) && (!orientationOption || /^--turn=[0-3]$/.test(orientationOption)) &&
  selection.length === ids.length + Number(Boolean(directoryOption)) + Number(Boolean(orientationOption)),
'Pass BUILDER OUTPUT SEED GENERATOR REGION and up to eight original medium or large City designs, with optional --turn=0..3.');
const began = performance.now();
const load = file => import(pathToFileURL(resolve(builder, file)));
const [{ builderHead, builderTree, git, inherited, sources }, { createPlacementContract, planBuildingPlacement },
  { hearthsDoorCrossing }, { createTradeFixtureContract }, { traceTradeNavigation }] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
  load('tools/building-pool/fixture-placement-contracts.mjs'), load('tools/building-pool/trace-trade-navigation.mjs'),
]);
const values = new Map();
const storage = { get length() { return values.size; }, key: index => [...values.keys()][index] ?? null,
  getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key) };
const { world } = await createMountainV8CandidateWorld(seedText, { confirmed: true, storage, generator,
  factory: { databases: async () => [], open() { throw Error('Native City service assessment is read-only'); } },
  locks: { request: (name, { mode }, run) => run({ name, mode }) },
  allowSurveyedFrontierFallback: true, allowRotatedStairFallback: true });
const site = discoverProceduralSettlementSite(world, ...region);
assert.ok(site?.classification === 'city');
mountSettlementConstruction(world, storage, { allowCompactPack1: true });
const snapshot = () => JSON.stringify([world.save(), world.pack2Snapshot(), [...values]]);
const before = snapshot();
const bearing = (x, z) => readSettlementPlotBearing(world, x, z, site.biome);
const assetRoot = new URL('../../assets/civilization/', import.meta.url);
const catalogRoot = new URL('http://localhost/assets/civilization/');
let terrain, production, archiveReads = 0, transferReads = 0, rejectedBeforeRead = 0;
const results = [], producerBlobs = new Map();
for (const canonicalId of ids) {
  const entry = inherited.get(canonicalId), source = sources.get(canonicalId);
  const auxiliary = site.biome === 'desert' && canonicalId.startsWith('r1:') && ['bathhouse', 'farm-barn'].includes(entry?.category);
  const tradeShop = ['bookshop', 'jeweler', 'tailor', 'butcher'].includes(entry?.category);
  const role = auxiliary ? 'auxiliary' : tradeShop ? 'commerce' : representedSettlementFunctions('city', [entry?.category])[0];
  if (!source || entry?.biome !== site.biome || !['medium', 'large'].includes(entry.size) || !role) {
    const result = { canonicalId, state: 'catalog-scope-refusal', biome: entry?.biome, size: entry?.size };
    results.push(result);
    rejectedBeforeRead++;
    console.log(JSON.stringify(result));
    continue;
  }
  if (!producerBlobs.has(source.sourcePath)) producerBlobs.set(source.sourcePath, git('rev-parse', builderHead + ':' + source.sourcePath));
  assert.equal(source.sourceBlob, producerBlobs.get(source.sourcePath));
  const { sourceVersion } = entry;
  const { blueprint: authoredBlueprint, archiveRead } = await readPinnedBlueprint(inherited, source, geometryDirectory);
  archiveReads += Number(archiveRead);
  transferReads += Number(!archiveRead);
  const producerId = authoredBlueprint.id;
  // The native placement contract addresses the canonical slot. The original
  // producer payload and its verified archive identity stay intact.
  const blueprint = producerId === canonicalId ? authoredBlueprint : { ...authoredBlueprint, id: canonicalId };
  const producer = producerId === canonicalId ? {} : { producerId };
  let institution, contract, hearthEntry, moduleCells;
  try {
    if (role === 'housing' || auxiliary) {
      production ??= await openOrdinaryDesertProduction({ assets: catalogRoot, async fetcher(url) {
        const relative = new URL(url).pathname.slice(catalogRoot.pathname.length);
        return new Response(await readFile(new URL(relative, assetRoot)));
      } });
      hearthEntry = production.catalog.get(canonicalId);
      assert.equal(hearthEntry?.sourceVersion, sourceVersion);
      if (auxiliary) assert.ok(hearthEntry.settlements?.includes('village'), 'Auxiliary service needs a qualified shared workplace');
      else assert.ok(hearthEntry.settlements?.includes('town') && production.residentCapacity(hearthEntry) > 0,
        'Exact medium or large residence needs a qualified shared house contract');
      contract = createPlacementContract(hearthEntry.placement);
    } else if (isOriginalInstitutionBlueprint(blueprint)) {
      institution = prepareOriginalInstitution(blueprint, sourceVersion, createPlacementContract);
      contract = institution.contract;
    } else if (isOriginalModuleBlueprint(blueprint)) {
      const staticPlacements = originalModuleStaticPlacements(blueprint, sourceVersion);
      moduleCells = staticPlacements.filter(({ asset }) => asset.startsWith('pack1:') || asset.startsWith('pack4:'));
      if (moduleCells.length > MANUAL14_MAX_CELLS) {
        results.push({ canonicalId, sourceVersion, ...producer, role, state: 'intrinsic-construction-limit',
          owner: 'manual14', cells: moduleCells.length, limit: MANUAL14_MAX_CELLS, attempts: 0 });
        console.log(JSON.stringify(results.at(-1)));
        continue;
      }
      contract = createPlacementContract(originalModulePlacement(blueprint, sourceVersion, site.biome));
    } else if (Array.isArray(blueprint.voxels)) {
      contract = createPlacementContract(createTradeFixtureContract(blueprint, { sourceVersion, turns: 0, maxFoundationCells: 3000 }));
    } else throw Error('Original source requires a different receiving construction owner');
  } catch (error) {
    results.push({ canonicalId, sourceVersion, ...producer, role, state: 'source-contract-exception', reason: error.message });
    console.log(JSON.stringify(results.at(-1)));
    continue;
  }
  const promising = [], seenPlots = new Set(), refusals = {};
  const hearth = hearthEntry && production.buildHearthsDoorSuccessor(blueprint);
  const roof = hearth || institution ? (hearth || institution.overlay).staticPlacements.filter(cell => cell.asset.startsWith('pack3:')) :
    blueprint.modules?.flatMap(module => module.cells.filter(([, , , asset]) => asset.startsWith('pack3:'))
      .map(([x, y, z, asset, metadata]) => ({ at: [x, y, z], asset, orientation: metadata?.orientation }))) ??
    blueprint.voxels?.filter(({ material }) => material.startsWith('pack3:')).map(({ x, y, z, material, orientation = 0 }) => ({
      at: [x, y, z], asset: material, orientation,
    })) ?? [];
  const authoredRoofOrientations = institution?.overlay.authoredRoofOrientations;
  const roofProfile = { staticPlacements: roof, authoredRoofOrientations };
  const forms = new Map(roof.map(({ asset, orientation = 'north' }) => [asset + ':' + orientation, { asset, orientation }]));
  const originalTurns = contract.orientations;
  const resolveRoof = authoredRoofOrientations ? resolveAuthoredPack3Asset : resolvePack3BuilderAsset;
  const orientations = originalTurns.filter(turn => {
    try {
      for (const { asset, orientation } of forms.values()) {
        const { yaw } = resolveRoof(asset, orientation);
        resolveRoof(asset, (yaw + turn) % 4);
      }
      return true;
    } catch (error) {
      if (error instanceof Pack3UncertifiedRotation) return false;
      throw error;
    }
  });
  const refusedTurns = originalTurns.filter(turn => !orientations.includes(turn));
  if (!orientations.length) {
    results.push({ canonicalId, sourceVersion, ...producer, role, state: 'intrinsic-orientation-refusal', refusedTurns, attempts: 0 });
    console.log(JSON.stringify(results.at(-1)));
    continue;
  }
  if (requestedTurn !== undefined && !orientations.includes(requestedTurn)) {
    const result = { canonicalId, sourceVersion, ...producer, role, state: 'requested-orientation-refusal', requestedTurn, refusedTurns, attempts: 0 };
    results.push(result);
    console.log(JSON.stringify(result));
    continue;
  }
  if (refusedTurns.length || requestedTurn !== undefined)
    contract = createPlacementContract({ ...contract, orientations: requestedTurn === undefined ? orientations : [requestedTurn] });
  if (!terrain) {
    const scan = scanVillageBearingTerrain(world, site, bearing, () => true);
    let step = scan.next();
    while (!step.done) step = scan.next();
    terrain = step.value;
  }
  const centers = rankExactVillageFoundationCenters(site, contract, terrain, () => false);
  const materialHeights = [...new Set([...roof, ...(moduleCells ?? [])].map(({ at }) => at[1]))], materialAlignments = new Map();
  let attempts = 0, indexedRefusals = 0;
  for (let offset = 0; offset < centers.length && promising.length < 4; offset += 8) {
    const search = scanHearthPlot(world, site, contract, planBuildingPlacement, 'city', {
      centers: centers.slice(offset, offset + 8), radius: 8, stride: 1, tradeApproach: !hearthEntry,
      screenFoundation: (x, z, turns) => screenIndexedFoundation(terrain, contract, x, z, turns),
      acceptPlacement(candidate) {
        const key = [candidate.plan.turns, ...candidate.plan.origin].join(',');
        if (seenPlots.has(key)) return 'already-tested-pose';
        seenPlots.add(key);
        if (materialHeights.length) {
          const { plan } = candidate, [x, y, z] = plan.origin;
          const alignment = [plan.turns, x - CHUNK_SIZE * Math.floor(x / CHUNK_SIZE), z - CHUNK_SIZE * Math.floor(z / CHUNK_SIZE),
            ...materialHeights.map(height => runtimeSectionForY(y + height))].join(',');
          if (!materialAlignments.has(alignment)) {
            const [width, , depth] = contract.dimensions;
            const at = tradePlacementTransform({ extents: { x: width, z: depth } }, plan);
            let refusal = null;
            try {
              if (roof.length) validateHearthRoofBudget(roofProfile, plan, at);
              if (moduleCells?.length) validateHearthManual14Budget(moduleCells, plan, at, true);
            }
            catch (error) {
              if (error instanceof Pack3ChunkBudgetExceeded) refusal = 'pack3-section-budget';
              else if (error instanceof Pack3UncertifiedRotation) refusal = 'pack3-uncertified-rotation';
              else if (error instanceof Manual14ChunkBudgetExceeded) refusal = 'manual14-section-budget';
              else throw error;
            }
            materialAlignments.set(alignment, refusal);
          }
          const refusal = materialAlignments.get(alignment);
          if (refusal) return refusal;
        }
        promising.push(candidate);
        return promising.length === 4;
      },
    });
    let step = search.next();
    while (!step.done) step = search.next();
    attempts += step.value.attempts;
    indexedRefusals += step.value.indexedRefusals ?? 0;
    for (const [reason, count] of Object.entries(step.value.refusals)) refusals[reason] = (refusals[reason] ?? 0) + count;
  }
  const mountedRefusals = [];
  let accepted;
  for (const candidate of promising) {
    const { plan } = candidate;
    try {
      const survey = { site, plots: [{ candidate }], isCurrent: () => true };
      const catalog = { loadBlueprint: (id, scope) => id === canonicalId && scope.version === sourceVersion &&
        scope.settlement === 'city' ? blueprint : null };
      const writer = await prepareSettlementMaterializer({ world, survey, catalog,
        buildHearthsDoorSuccessor: hearthEntry && production.buildHearthsDoorSuccessor });
      let readback;
      const stage = writer.stage(storage, value => { readback = value; });
      assert.ok(stage.ok && readback.reopened?.source === 'primary');
      const { world: cold } = readback.reopened;
      mountSettlementConstruction(cold, readback.storage, { allowCompactPack1: readback.allowCompactPack1 });
      assert.ok(hasWalkableSettlementEntrance(cold, candidate), 'Original public approach is unusable');
      let interiors;
      if (hearthEntry) {
        const plots = [{ canonicalId, sourceVersion, origin: plan.origin, turns: plan.turns }];
        if (auxiliary) {
          const [verified] = inspectDesertVillageWorkplaces(cold, plots);
          assert.ok(verified?.publicCell, 'The original staffed service requires its mounted workday and public stance');
          interiors = { occupation: verified.contract.occupation, route: verified.route, publicCell: verified.publicCell };
        } else {
          const homes = inspectSettlementHomes(cold, site.id, plots, production.homeTemplates, site.biome);
          assert.equal(homes.length, production.residentCapacity(hearthEntry), 'Every original room requires its verified bed and grounded two-way course');
          interiors = { rooms: homes.map(({ id, room, bed, bedVariant, bedRotation, route }) =>
            ({ id, room, bed, bedVariant, bedRotation, routePositions: route.length })), exactColdHousing: true };
        }
      } else if (institution) interiors = verifyOriginalInstitution(cold, blueprint, institution, plan, hearthsDoorCrossing);
      else if (isOriginalModuleBlueprint(blueprint)) interiors = verifyOriginalModuleNavigation(cold, blueprint, plan);
      else if (Array.isArray(blueprint.voxels)) {
        const at = tradePlacementTransform(blueprint, plan);
        const routeTargets = readOriginalTradeRouteTargets(blueprint);
        interiors = traceTradeNavigation({ ...blueprint, routeTargets }, point => !collides(cold, ...at(point, 0)));
        assert.ok(interiors.reachedPositions > 0);
        if (tradeShop) interiors.workday = verifyAuthoredServiceWorkday(cold, blueprint, plan, { shopCounter: true });
      }
      await writeFile(output + '.' + canonicalId.replaceAll(':', '-') + '.stage.json', stage.record, { flag: 'wx' });
      accepted = { origin: plan.origin, turns: plan.turns, foundations: plan.foundationCells,
        stageSha256: createHash('sha256').update(stage.record).digest('hex'), mountedEntrances: plan.entrances, interiors };
      break;
    } catch (error) {
      mountedRefusals.push({ origin: plan.origin, type: error.name, reason: error.message });
    }
  }
  const result = { canonicalId, sourceVersion, ...producer, role, state: accepted ? 'native-placement' : 'exception', centers: centers.length,
    attempts, indexedRefusals, refusals, mountedRefusals, ...(refusedTurns.length && { refusedTurns }), accepted };
  results.push(result);
  console.log(JSON.stringify(result));
}
assert.equal(snapshot(), before);
await writeFile(output, JSON.stringify({ builderHead, builderTree, seed, generator, site, geometryReads: archiveReads + transferReads,
  ...(requestedTurn !== undefined && { requestedTurn }), archiveReads, transferReads, rejectedBeforeRead, results,
  saveUnchanged: true, productionQualified: false,
  milliseconds: Math.round(performance.now() - began) }, null, 2) + '\n', { flag: 'wx' });
