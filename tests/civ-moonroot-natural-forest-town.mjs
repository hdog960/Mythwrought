import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing, settlementClassAtRegion, settlementBiomeAt } from '../src/civilization/site-discovery.mjs';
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

const [builder, out, mode] = process.argv.slice(2);
assert.ok(builder && out && (mode === undefined || mode === '--preflight'), 'Pass the pinned Builder, fresh report and optional --preflight.');
const started = performance.now();
const path = 'docs/developer-checkpoints/evidence/2026-12-13/v932-business-original-forest-lumberyard-27206_-2_9-stage.json.gz';
const sha = value => createHash('sha256').update(value).digest('hex');
const record = gunzipSync(await readFile(path));
const scope = {seed:27206,site:'civ:surface-v1:27206:-2:9',generator:'mythwrought-world-ascension-v55'};
assert.equal(sha(record),'cae67995b60b55704f86aa63d12b3e066825ab947405df5b7454177219f34760');
const {stage} = openVillagePlacementStage(record.toString('utf8'),scope);
assert.ok(stage);
assert.equal(settlementClassAtRegion(scope.seed,-2,9),'town');
const [lumberyard] = stage.plots;
assert.equal(lumberyard.canonicalId,'r3:lumberyard:enchanted-forest:small:1');

const {builderHead,builderTree,inherited,sources} = await openPinnedBuilderSources(builder);
const sourceId = 'r2:market-square:enchanted-forest:large:01';
const pins = [sources.get(sourceId),sources.get(lumberyard.canonicalId)];
assert.equal(pins[1].version,lumberyard.sourceVersion);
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
const [ox,oy,oz] = lumberyard.origin;
const [marketWidth,,marketDepth] = contract.dimensions;
const [yardWidth,,yardDepth] = pins[1].dimensions;
const x=ox + Math.floor(yardWidth/2)-Math.floor(marketWidth/2);
const z=oz + Math.floor(yardDepth/2)-Math.floor(marketDepth/2);
const window = [x-3,z-3,x+3,z+3];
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
const refused = {};
const compatible = [];
for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
  const origin = [x + dx, oy, z + dz];
  const reason = ownerRefusal({ origin, turns: 0 });
  if (reason) refused[reason] = (refused[reason] ?? 0) + 1;
  else compatible.push(origin);
}
compatible.sort((a,b)=>Math.abs(a[0]-x)+Math.abs(a[2]-z)-Math.abs(b[0]-x)-Math.abs(b[2]-z));
const report = { scope: mode === '--preflight' ? 'Original physical owner phase preflight' : 'Signed original Forest Town bearing window',
  priorStageSha256:sha(record),preimageSha256:sha(JSON.stringify(stage.before)),world:scope,
  original:{builderHead,builderTree,canonicalId:sourceId,version:pins[0].version,payload,
    dimensions:contract.dimensions,foundationColumns:contract.foundations.length,setbacks:contract.setbacks,
    maxFoundationDepth:contract.maxFoundationDepth,maxSurfaceRise:contract.maxSurfaceRise,maxFoundationCells:contract.maxFoundationCells},
  prior:{id:lumberyard.canonicalId,origin:lumberyard.origin,dimensions:pins[1].dimensions},
  window,elevation:oy,ownerPhaseOrigins:compatible,refused,seedBiomeForWindowCenter:settlementBiomeAt(x,z,scope.seed),elapsedMs:Math.round(performance.now()-started)};

if (mode !== '--preflight') {
  const begin = performance.now();
  const storage = storageForVillageImage(scope.seed, stage.before);
  const { world, source } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
  assert.equal(source, 'primary');
  assert.equal(world.base.generationProfile.generator, scope.generator);
  mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
  const before = () => readVillagePlacementSave(storage, scope.seed, { includePack3: true });
  assert.deepEqual(before(), stage.before, 'Opening the signed preimage must preserve all native save bytes');
  const site = discoverProceduralSettlementSite(world, -2, 9);
  assert.ok(site && site.id === scope.site && site.classification === 'town' && site.biome === 'enchanted-forest');
  const anchor = [x + Math.floor(marketWidth / 2), oy, z + Math.floor(marketDepth / 2)];
  const radius = 3, reach = Math.floor(Math.max(marketWidth, marketDepth) / 2) + contract.setbacks + radius + 1;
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
await writeFile(out, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ ...report, ownerPhaseOrigins: compatible.slice(0,5), ownerPhaseCount: compatible.length }));
