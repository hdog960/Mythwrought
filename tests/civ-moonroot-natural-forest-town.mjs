import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { proceduralSettlementSites, readSettlementPlotBearing, settlementClassAtRegion, settlementBiomeAt } from '../src/civilization/site-discovery.mjs';
import { readOriginalTradeRouteTargets, tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { validateHearthRoofBudget } from '../src/civilization/hearth-materializer.mjs';
import { resolveManualFivePackAsset } from '../src/builder-assets/manual-five-pack.mjs';
import { Manual14ChunkBudgetExceeded, validateManual14ChunkBudgets } from '../src/builder-assets/manual14-mesh.mjs';
import { Pack3ChunkBudgetExceeded } from '../src/builder-assets/pack3-runtime.mjs';
import { openPinnedBuilderSources, authenticatePinnedBlueprint } from '../tools/civilization/pinned-builder-sources.mjs';

import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { readVillagePlacementSave } from '../src/civilization/placement-save-repair.mjs';
import { mountSettlementConstruction, prepareSettlementMaterializer } from '../src/civilization/settlement-materializer.mjs';
import { scanVillageBearingTerrain, screenIndexedFoundation } from '../src/civilization/settlement-foundation-centers.mjs';
import { scanHearthPlot } from '../src/civilization/village-plot.mjs';
import { storageForVillageImage, inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';
import { verifyAuthoredServiceWorkday } from '../tools/civilization/original-service-workday.mjs';
import { collides } from '../src/voxel.mjs';

const [builder, out, ...flags] = process.argv.slice(2);
const preflight = flags.includes('--preflight');
const firstAlternate = flags.includes('--v120-alternate');
const secondAlternate = flags.includes('--v120-second-alternate');
assert.ok(builder && out && !(firstAlternate && secondAlternate) &&
  flags.length === Number(preflight) + Number(firstAlternate) + Number(secondAlternate),
  'Pass the pinned Builder, fresh report, optional --preflight and at most one v120 alternate.');
const useV120 = firstAlternate || secondAlternate;
const siteIndex = secondAlternate ? 2 : Number(firstAlternate);
const started = performance.now();
const cases = {
  v55: {
    path: 'docs/developer-checkpoints/evidence/2026-12-13/v932-business-original-forest-lumberyard-27206_-2_9-stage.json.gz',
    recordSha256: 'cae67995b60b55704f86aa63d12b3e066825ab947405df5b7454177219f34760',
    beforeSha256: 'cf7a2be36066df87e120fa83a0ea8d92f843c9c03c8fb1e05336e2b81b99a2ec',
    seed: 27206, generator: 'mythwrought-world-ascension-v55', receiptRegion: [-2, 9], targetRegion: [-2, 9],
  },
  v120: {
    path: 'docs/developer-checkpoints/evidence/2026-12-14/original-alderlamps-v120-independent-stage-pair.json.gz',
    recordSha256: '356718e7c9d6d3c87bc82195b71a7829625c67b8a2052908aa65529e37b83bd4',
    beforeSha256: '0eae6fcb25518b9d49e6a17e7f64495e1c4462dd5be2704e33de66a906a87059',
    seed: 167826651, generator: 'mythwrought-world-ascension-v120', receiptRegion: [-1, -1], targetRegion: [-3, -4],
  },
};
const selected = useV120 ? cases.v120 : cases.v55;
const siteId = region => 'civ:surface-v1:' + [selected.seed, ...region].join(':');
const sha = value => createHash('sha256').update(value).digest('hex');
const archive = gunzipSync(await readFile(selected.path)).toString('utf8');
const record = useV120 ? JSON.parse(archive).placement : archive;
const scope = { seed: selected.seed, site: siteId(selected.targetRegion), generator: selected.generator };
const receiptScope = { ...scope, site: siteId(selected.receiptRegion) };
assert.equal(sha(record), selected.recordSha256);
const { stage } = openVillagePlacementStage(record, receiptScope);
assert.ok(stage);
assert.equal(sha(JSON.stringify(stage.before)), selected.beforeSha256);
assert.equal(settlementClassAtRegion(scope.seed, ...selected.targetRegion), 'town');
const [predecessor] = stage.plots;
const studyPath = 'docs/developer-checkpoints/evidence/2026-12-14/original-forest-markets-v120-native-terrain.json';
let primary;
if (useV120) {
  const study = await readFile(studyPath);
  assert.equal(sha(study), '69824bf513889ced3a15cb19f555433445d5da362a338d3c2255851da6e25ac1');
  primary = JSON.parse(study).rows.find(row => row.site.id === scope.site)?.site;
  assert.ok(primary && primary.classification === 'town' && primary.biome === 'enchanted-forest');
  assert.deepEqual(JSON.parse(stage.before.base[0]).edits, []);
} else assert.equal(predecessor.canonicalId, 'r3:lumberyard:enchanted-forest:small:1');

const {builderHead,builderTree,inherited,sources} = await openPinnedBuilderSources(builder);
const sourceId = 'r2:market-square:enchanted-forest:large:01';
const pins = [sources.get(sourceId), sources.get(predecessor.canonicalId)];
assert.equal(pins[1].version, predecessor.sourceVersion);
const blueprint = await inherited.inspectBlueprint(sourceId,pins[0].version);
const payload = authenticatePinnedBlueprint(blueprint,pins[0]);
assert.equal(payload,'773ea5a02a824d3b40d54767d4c30efdd859be8318b16368edda03c5a8edb620');
const [{ createPlacementContract, planBuildingPlacement }, {createTradeFixtureContract}, {traceTradeNavigation}] = await Promise.all([
  import(pathToFileURL(resolve(builder,'src/building-pool/unified/placement.mjs'))),
  import(pathToFileURL(resolve(builder,'tools/building-pool/fixture-placement-contracts.mjs'))),
  import(pathToFileURL(resolve(builder,'tools/building-pool/trace-trade-navigation.mjs')))
]);
const contract = createPlacementContract(createTradeFixtureContract(blueprint,{
  sourceVersion:pins[0].version,turns:0,maxFoundationCells:3000
}));
assert.deepEqual(contract.orientations,[0]);
const staticPlacements = blueprint.voxels.filter(cell=>cell.material.startsWith('pack3:')).map(({x,y,z,material,orientation=0})=>
  ({at:[x,y,z],asset:material,orientation}));
const baseFittings = blueprint.voxels.filter(cell=>/^pack[14]:/.test(cell.material)).map(({x,y,z,material,orientation=0,physicalVariant})=>{
  const shape=resolveManualFivePackAsset(material,{orientation,variant:physicalVariant});
  return { at:[x,y,z],asset:material,shape,numericId:shape.numericId,sourcePack:shape.sourcePack,
    orientation:shape.orientation,variant:shape.variant };
});
const [marketWidth, , marketDepth] = contract.dimensions;
const halfWidth = Math.floor(marketWidth / 2), halfDepth = Math.floor(marketDepth / 2);
const [ox, oy, oz] = predecessor.origin, [w, , d] = pins[1].dimensions;
const initialCenter = primary?.center ?? [ox + Math.floor(w / 2), oy, oz + Math.floor(d / 2)];
const radius = 3;
function ownerRefusal(plan) {
  const at = tradePlacementTransform(blueprint, plan);
  try {
    validateHearthRoofBudget({ staticPlacements }, plan, at);
    validateManual14ChunkBudgets(baseFittings.map(entry => ({ ...entry, at: at(entry.at) })), { allowCompactPack1: true });
  } catch (error) {
    if (error instanceof Pack3ChunkBudgetExceeded) return 'pack3-section-budget';
    if (error instanceof Manual14ChunkBudgetExceeded) return 'manual14-section-budget';
    throw error;
  }
  return undefined;
}
function sourcePhases([cx, elevation, cz]) {
  const x = cx - halfWidth, z = cz - halfDepth;
  const window = [x - radius, z - radius, x + radius, z + radius];
  const refused = {}, ownerPhaseOrigins = [];
  for (let dz = -radius; dz <= radius; dz++) for (let dx = -radius; dx <= radius; dx++) {
    const origin = [x + dx, elevation, z + dz];
    const reason = ownerRefusal({ origin, turns: 0 });
    if (reason) refused[reason] = (refused[reason] ?? 0) + 1;
    else ownerPhaseOrigins.push(origin);
  }
  ownerPhaseOrigins.sort((a,b)=>Math.abs(a[0]-x)+Math.abs(a[2]-z)-Math.abs(b[0]-x)-Math.abs(b[2]-z));
  return { window, elevation, ownerPhaseOrigins, refused, seedBiomeForWindowCenter: settlementBiomeAt(cx,cz,scope.seed) };
}
const report = { scope: preflight ? 'Original physical owner phase preflight' : 'Signed original Forest Town bearing window',
  priorStageSha256:sha(record),preimageSha256:sha(JSON.stringify(stage.before)),world:scope, receiptScope,
  original:{builderHead,builderTree,canonicalId:sourceId,version:pins[0].version,payload,
    dimensions:contract.dimensions,foundationColumns:contract.foundations.length,setbacks:contract.setbacks,
    maxFoundationDepth:contract.maxFoundationDepth,maxSurfaceRise:contract.maxSurfaceRise,maxFoundationCells:contract.maxFoundationCells},
  prior:{id:predecessor.canonicalId,origin:predecessor.origin,dimensions:pins[1].dimensions},
  ...sourcePhases(initialCenter), elapsedMs:Math.round(performance.now()-started)};

async function surveyNatural() {
  const begin = performance.now();
  const storage = storageForVillageImage(scope.seed, stage.before);
  const { world, source } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
  assert.equal(source, 'primary');
  assert.equal(world.base.generationProfile.generator, scope.generator);
  const includePack3 = Object.hasOwn(stage.before, 'pack3');
  mountSettlementConstruction(world, storage, { includePack3, allowCompactPack1: true });
  const before = () => readVillagePlacementSave(storage, scope.seed, { includePack3 });
  assert.deepEqual(before(), stage.before, 'Opening the signed preimage must preserve all native save bytes');
  const siteTrials = [];
  for (const site of proceduralSettlementSites(world, ...selected.targetRegion)) {
    assert.ok(site.id === scope.site && site.classification === 'town' && site.biome === 'enchanted-forest');
    siteTrials.push(site);
    if (siteTrials.length >= (useV120 ? 3 : 1)) break;
  }
  if (primary) assert.deepEqual(siteTrials[0], primary, 'The recorded v120 primary site must agree after reopening');
  report.siteTrials = siteTrials;
  const site = siteTrials[siteIndex];
  if (!site) {
    assert.deepEqual(before(), stage.before, 'The recovered source preimage must remain unchanged');
    report.natural = { state: 'no-authenticated-alternate', accepted: false, sampledResidentBytes: process.memoryUsage().rss };
    return;
  }
  const anchor = useV120 ? site.center : initialCenter;
  if (useV120) report.alternateSourcePhases = sourcePhases(anchor);
  const reach = Math.floor(Math.max(marketWidth, marketDepth) / 2) + contract.setbacks + radius + 1;
  const scan = scanVillageBearingTerrain(world, { ...site, center: anchor },
    (wx, wz) => readSettlementPlotBearing(world, wx, wz, site.biome), () => true, reach);
  let step = scan.next();
  while (!step.done) step = scan.next();
  const terrain = step.value;
  const physical = scanHearthPlot(world, site, contract, planBuildingPlacement, 'town', {
    centers: [anchor], radius, stride: 1, tradeApproach: true,
    screenFoundation: (wx, wz, turns) => screenIndexedFoundation(terrain, contract, wx, wz, turns),
    screenPose: plan => ownerRefusal(plan) ?? true,
  });
  let result = physical.next();
  while (!result.done) result = physical.next();
  const { candidate, ...diagnostics } = result.value;
  report.natural = { site, bearingColumns: terrain.size ** 2, ...diagnostics, accepted: Boolean(candidate),
    milliseconds: Math.round(performance.now() - begin), sampledResidentBytes: process.memoryUsage().rss };
  if (candidate) {
    const { plan } = candidate;
    report.natural.placement = { origin: plan.origin, turns: plan.turns, foundationCells: plan.foundationCells };
    report.natural.approach = candidate.approaches[0];
    const prepared = await prepareSettlementMaterializer({
      world, survey: { site, plots: [{ candidate }], isCurrent: () => true },
      catalog: { loadBlueprint: (id, { settlement, version }) =>
        id === sourceId && settlement === 'town' && version === pins[0].version ? blueprint : null },
    });
    const mounted = prepared.stage(storage);
    assert.equal(mounted.ok, true, mounted.state);
    const targets = readOriginalTradeRouteTargets(blueprint);
    const names = blueprint.voxels.filter(({role, material}) => material === 'pack5:087' && role?.endsWith('-stock-display'))
      .map(({role}) => role.slice(0, -'-stock-display'.length)).sort();
    assert.equal(names.length, 8);
    report.natural.cold = await inspectSavedVillageStage(mounted.record, cold => {
      const at = tradePlacementTransform(blueprint, plan);
      const circulation = traceTradeNavigation({ ...blueprint, routeTargets: targets }, point => !collides(cold, ...at(point, 0)));
      const workday = verifyAuthoredServiceWorkday(cold, blueprint, plan);
      const stalls = verifyAuthoredServiceWorkday(cold, blueprint, plan, { marketStalls: true });
      assert.deepEqual(stalls.map(({visitor}) => visitor?.name).sort(), names);
      return { circulation, workday, stalls };
    }, { allowCompactPack1: true });
    report.natural.stageSha256 = sha(mounted.record);
    await writeFile(out + '.stage.json', mounted.record, { flag: 'wx' });
  }
  assert.deepEqual(before(), stage.before, 'The recovered source preimage must remain unchanged');
}
if (!preflight) await surveyNatural();
await writeFile(out, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ ...report, ownerPhaseOrigins: report.ownerPhaseOrigins.slice(0,5), ownerPhaseCount: report.ownerPhaseOrigins.length }));
