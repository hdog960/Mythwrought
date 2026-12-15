import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { Manual14ChunkBudgetExceeded, validateManual14ChunkBudgets } from '../../src/builder-assets/manual14-mesh.mjs';
import { Pack3UncertifiedRotation } from '../../src/builder-assets/pack3.mjs';
import { Pack3ChunkBudgetExceeded } from '../../src/builder-assets/pack3-runtime.mjs';
import { validateHearthRoofBudget } from '../../src/civilization/hearth-materializer.mjs';
import { prepareOriginalMountainMarket } from '../../src/civilization/original-mountain-market.mjs';
import { rankExactVillageFoundationCenters, scanVillageBearingTerrain } from '../../src/civilization/settlement-foundation-centers.mjs';
import { mountSettlementConstruction, prepareSettlementMaterializer } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, mayHaveSettlementBiome, readSettlementPlotBearing, settlementClassAtRegion }
  from '../../src/civilization/site-discovery.mjs';
import { readOriginalTradeRouteTargets, tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { scanHearthPlot } from '../../src/civilization/village-plot.mjs';
import { createMountainV8CandidateWorld } from '../../src/manual-biomes/mountain-v8-new-world-admission.mjs';
import { collides } from '../../src/voxel.mjs';
import { PHYSICAL_MAX_Y } from '../../src/world-height.mjs';
import { originalRegionalMarketStallNames, verifyAuthoredServiceWorkday } from './original-service-workday.mjs';
import { authenticatePinnedBlueprint, openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage } from './village-plot-replay.mjs';

const [builder, ledgerFile, output, seedText, requestedGenerator, biome, ...flags] = process.argv.slice(2);
const seed = Number(seedText), regionFlag = flags.find(flag => flag.startsWith('--region='));
const region = regionFlag?.slice('--region='.length).split(',').map(Number);
const classFlag = flags.find(flag => flag.startsWith('--class='));
const priorPosesFlag = flags.find(flag => flag.startsWith('--prior-poses='));
const classification = classFlag?.slice('--class='.length) ?? 'town';
const wanted = flags.filter(flag => flag.startsWith('--source=')).map(flag => flag.slice('--source='.length));
assert.ok(builder && ledgerFile && output && seedText && seed === (seed | 0) && requestedGenerator && biome &&
  (!regionFlag || region.length === 2 && region.every(Number.isSafeInteger)) &&
  (!priorPosesFlag || regionFlag) && ['town', 'city'].includes(classification) &&
  flags.length === wanted.length + Number(Boolean(regionFlag)) + Number(Boolean(classFlag)) + Number(Boolean(priorPosesFlag)) &&
  new Set(wanted).size === wanted.length);
const began = performance.now(), sha = value => createHash('sha256').update(value).digest('hex');
const ledgerBytes = await readFile(ledgerFile), ledger = JSON.parse(ledgerBytes);
const { builderHead, builderTree, git, inherited, sources } = await openPinnedBuilderSources(builder);
assert.deepEqual([ledger.builderHead, ledger.builderTree, ledger.category ?? ledger.workdayRole],
  [builderHead, builderTree, 'market-square']);
const indexBytes = await readFile(resolve(builder, 'docs/building-pool/unified/qualification/fixture-placement-candidates.json'));
assert.equal(sha(indexBytes), ledger.originalIndexSha256);
const fixtures = new Map(JSON.parse(indexBytes).rows.map(row => [row.canonicalId, row]));
const selected = ledger.results.filter(row => row.state === 'native-compatible' &&
  row.canonicalId.split(':')[2] === biome && (!wanted.length || wanted.includes(row.canonicalId)));
assert.ok(selected.length > 0 && (!wanted.length || selected.length === wanted.length));
const priorBytes = priorPosesFlag && await readFile(priorPosesFlag.slice('--prior-poses='.length));
const prior = priorBytes && JSON.parse(priorBytes);
if (prior) assert.deepEqual([prior.builderHead, prior.builderTree, prior.ledgerSha256, prior.seed, prior.biome,
  prior.classification ?? 'town', prior.generator], [builderHead, builderTree, sha(ledgerBytes), seed, biome, classification, requestedGenerator]);
const load = path => import(pathToFileURL(resolve(builder, path)));
const [{ createPlacementContract, planBuildingPlacement }, { createTradeFixtureContract }, { traceTradeNavigation }] =
  await Promise.all([load('src/building-pool/unified/placement.mjs'), load('tools/building-pool/fixture-placement-contracts.mjs'),
    load('tools/building-pool/trace-trade-navigation.mjs')]);

const values = new Map();
const storage = { get length() { return values.size; }, key: index => [...values.keys()][index] ?? null,
  getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)),
  removeItem: key => values.delete(key) };
const { world } = await createMountainV8CandidateWorld(seedText, {
  confirmed: true, generator: requestedGenerator, storage,
  factory: { databases: async () => [], open() { throw Error('Native market probe is read-only'); } },
  locks: { request: (name, { mode }, run) => run({ name, mode }) },
  allowSurveyedFrontierFallback: true, allowRotatedStairFallback: true,
});
mountSettlementConstruction(world, storage, { allowCompactPack1: true });
const before = JSON.stringify([world.save(), world.pack2Snapshot()]);
const candidates = [];
if (region) candidates.push(region);
else {
  for (let z = -5; z <= 5; z++) for (let x = -5; x <= 5; x++) {
    if (settlementClassAtRegion(seed, x, z) === classification && mayHaveSettlementBiome(seed, x, z, biome, true)) candidates.push([x, z]);
  }
  candidates.sort(([a, b], [x, z]) => Math.hypot(a, b) - Math.hypot(x, z));
}
const sites = candidates.map(([x, z]) => discoverProceduralSettlementSite(world, x, z))
  .filter(site => site?.biome === biome && site.classification === classification).slice(0, 3);
const opened = [];
for (const row of sites.length ? selected : []) {
  const { canonicalId, sourceVersion } = row;
  const origin = sources.get(canonicalId);
  assert.equal(origin.version, sourceVersion);
  assert.equal(git('rev-parse', builderHead + ':' + origin.sourcePath), origin.sourceBlob);
  const blueprint = await inherited.inspectBlueprint(canonicalId, sourceVersion);
  const payload = authenticatePinnedBlueprint(blueprint, origin);
  const fixture = fixtures.get(canonicalId);
  if (fixture) assert.equal(fixture.sourceVersion, sourceVersion);
  const contract = createPlacementContract(fixture?.placement ??
    createTradeFixtureContract(blueprint, { sourceVersion, turns: 0, maxFoundationCells: 3000 }));
  opened.push({ blueprint, contract, original: row, payload });
}

function placementFilter(blueprint, plan) {
  if (blueprint.voxels.some(cell => cell.material.startsWith('pack5:') && plan.origin[1] + cell.y > PHYSICAL_MAX_Y))
    return 'original-fixture-height';
  const at = tradePlacementTransform(blueprint, plan);
  const roof = blueprint.voxels.filter(cell => cell.material.startsWith('pack3:'))
    .map(({ x, y, z, material, orientation = 0 }) => ({ at: [x, y, z], asset: material, orientation }));
  const overlay = biome === 'mountain' ? prepareOriginalMountainMarket(blueprint, plan).overlay : { staticPlacements: roof };
  const overrides = new Set((blueprint.nativeMaterialOverrides ?? []).map(row => row.at.join()));
  const artisans = blueprint.voxels.flatMap(({ x, y, z, material, orientation = 0, physicalVariant }) => {
    if (!/^pack[14]:/.test(material) || overrides.has([x, y, z].join())) return [];
    const shape = resolveManualFivePackAsset(material, { orientation: (orientation + plan.turns) % 4, variant: physicalVariant });
    return [{ at: at([x, y, z]), asset: material, shape, numericId: shape.numericId, sourcePack: shape.sourcePack,
      orientation: shape.orientation, variant: shape.variant }];
  });
  try {
    validateHearthRoofBudget(overlay, plan, at);
    validateManual14ChunkBudgets(artisans, { allowCompactPack1: true });
  } catch (error) {
    if (!(error instanceof Manual14ChunkBudgetExceeded || error instanceof Pack3ChunkBudgetExceeded ||
        error instanceof Pack3UncertifiedRotation)) throw error;
    return error.name;
  }
  return true;
}

const rows = [];
for (const site of sites) {
  const started = performance.now();
  let indexed;
  if (!prior) {
    const terrain = scanVillageBearingTerrain(world, site, (x, z) => readSettlementPlotBearing(world, x, z, biome), () => true);
    do { indexed = terrain.next(); } while (!indexed.done);
  }
  const priorSite = prior?.rows.find(row => row.site.id === site.id);
  if (prior) assert.deepEqual(priorSite?.site, site);
  const bearingMilliseconds = Math.round(performance.now() - started);
  const results = [];
  for (const { blueprint, contract, original, payload } of opened) {
    const { canonicalId, sourceVersion } = original;
    const attempts = new Set(), promising = [], refused = {};
    let checked = 0;
    const old = priorSite?.results.find(row => row.canonicalId === canonicalId);
    const centers = prior ? [] : rankExactVillageFoundationCenters(site, contract, indexed.value, () => false);
    if (prior) assert.deepEqual([old?.sourceVersion, old?.payload], [sourceVersion, payload]);
    const searches = prior ? old.tested.map(pose => {
      const [x, y, z] = pose.origin;
      const [w, , d] = contract.dimensions;
      const [width, depth] = pose.turns % 2 ? [d, w] : [w, d];
      return { centers: [[x + Math.floor(width / 2), y, z + Math.floor(depth / 2)]], radius: 1, priorPose: pose };
    }) : [centers.slice(0, 8), centers.slice(8)].map(group => ({ centers: group, radius: 8 }));
    for (const { centers: group, radius, priorPose } of searches) {
      const scan = scanHearthPlot(world, site, contract, planBuildingPlacement, classification, {
        centers: group, radius, stride: 1, tradeApproach: true,
        acceptPlacement(candidate) {
          const { plan } = candidate;
          if (priorPose && (plan.turns !== priorPose.turns || plan.origin.some((value, axis) => value !== priorPose.origin[axis])))
            return 'other-pose';
          const key = [plan.turns, ...plan.origin].join();
          if (attempts.has(key)) return 'already-attempted';
          attempts.add(key);
          const fit = placementFilter(blueprint, plan);
          if (fit !== true) return fit;
          promising.push(candidate);
          return Boolean(priorPose) || promising.length === 4;
        },
      });
      let result;
      do { result = scan.next(); } while (!result.done);
      checked += result.value.attempts;
      for (const [reason, count] of Object.entries(result.value.refusals)) refused[reason] = (refused[reason] ?? 0) + count;
      if (promising.length === 4) break;
    }
    const tested = [];
    for (const candidate of promising) {
      const { plan } = candidate;
      try {
        const prepared = await prepareSettlementMaterializer({ world, survey: { site, plots: [{ candidate }], isCurrent: () => true },
          catalog: { loadBlueprint: (id, { settlement, version }) =>
            id === canonicalId && settlement === classification && version === sourceVersion ? blueprint : null } });
        const mounted = prepared.stage(storage);
        if (!mounted.ok) throw Error(mounted.state);
        const witness = await inspectSavedVillageStage(mounted.record, cold => {
          const at = tradePlacementTransform(blueprint, plan), routeTargets = readOriginalTradeRouteTargets(blueprint);
          const circulation = traceTradeNavigation({ ...blueprint, routeTargets }, point => !collides(cold, ...at(point, 0)));
          const workday = verifyAuthoredServiceWorkday(cold, blueprint, plan);
          const inheritedStalls = original.stalls ?? original.marketStalls?.map(({ visitor }) => visitor.name) ?? [];
          const stallNames = [...new Set([...inheritedStalls, ...originalRegionalMarketStallNames(blueprint, plan)])];
          const stalls = stallNames.length ? verifyAuthoredServiceWorkday(cold, blueprint, plan, { marketStalls: true }) : [];
          const exceptions = stalls.filter(row => row.refusal);
          assert.ok(!exceptions.length, 'Original named market stalls refused: ' + JSON.stringify(exceptions));
          assert.deepEqual(stalls.map(({ visitor }) => visitor.name).sort(), stallNames.sort());
          let produce;
          // This inherited market carries an explicit room, counter and stock display.
          if (canonicalId === 'r2:market-square:desert:medium:04') {
            try { produce = verifyAuthoredServiceWorkday(cold, blueprint, plan, { produceCounter: true }); }
            catch (error) { produce = { refusal: error.message }; }
          }
          return { circulation, workday, stalls, ...(produce && { produce }) };
        }, { allowCompactPack1: world.manual14Layer.allowCompactPack1 });
        const staged = output + '.' + site.id.split(':').slice(-2).join('_') + '.' + canonicalId.split(':').slice(-2).join('-') + '.stage.json';
        await writeFile(staged, mounted.record, { flag: 'wx' });
        tested.push({ origin: plan.origin, turns: plan.turns, foundationCells: plan.foundationCells,
          approach: candidate.approaches[0], stageSha256: sha(mounted.record), ...witness });
        break;
      } catch (error) {
        tested.push({ origin: plan.origin, turns: plan.turns, failure: String(error.message).split('\n')[0] });
      }
    }
    results.push({ canonicalId, sourceVersion, payload, centers: centers.length, checked, refused, tested });
  }
  rows.push({ site, bearingMilliseconds, results });
}
assert.equal(JSON.stringify([world.save(), world.pack2Snapshot()]), before);
await writeFile(output, JSON.stringify({ builderHead, builderTree, ledgerSha256: sha(ledgerBytes), seed, biome,
  ...(classFlag && { classification }),
  generator: world.base.generationProfile.generator, geometryReads: opened.length, milliseconds: Math.round(performance.now() - began),
  ...(prior && { poseEvidenceSha256: sha(priorBytes) }), ordinarySettlementQualified: false, rows }, null, 2) + '\n', { flag: 'wx' });
