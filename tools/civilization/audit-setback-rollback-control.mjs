import assert from 'node:assert/strict';
import {markMobSourceMutation} from '../../src/mobs/source-edit-epoch.mjs';
import {inspectAuthoredSetbackTrim} from './authored-setback-trim.mjs';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { buildHearthsDoorSuccessor } from '../../assets/civilization/seed42/catalog-runtime.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { previewSettlementFootprintCuts, settlementFootprintBounds } from '../../src/civilization/settlement-footprint-cuts.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing, settlementBiomeAt, settlementRegionContains } from '../../src/civilization/site-discovery.mjs';
import { inspectTerrainPreparationCell } from '../../src/civilization/terrain-preparation-protection.mjs';
import { prepareHearthVillagePlacement, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { nativeHearthOverlay } from './native-hearth-overlay.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { replayVillageExtension } from './village-plot-replay.mjs';

const [builder, output] = process.argv.slice(2);
assert.ok(builder && output, 'Pass the pinned Builder checkout and a new evidence ZIP destination (.json.gz)');
const start = performance.now();
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const seed = -1828312652;
const canonicalId = 'r1:tavern:temperate:small:001';
const sourceVersion = '3dede30aa91d99bc3993e422243b5e17102507101a2a8d4dcaa5580e51341bba';
const producer = 'b0c07602dd5625aed10d42f566bb60e18fa661dc';
const origin = [1990, 9, 329], turns = 0;
const pose = { origin, turns };
const anchor = [1995, 9, 312];
const cuts = [[2000, 9, 328], [2001, 9, 328], [2002, 9, 328], [2002, 9, 329]];
const extension = 'thistle-and-tankard';
const source = await readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-14/ordinary-temperate-v1162-recovered-stages.json.gz', import.meta.url));
assert.equal(sha(source), '6c1df5c73c7ec294b6952eeb27753d9de050f22e082da81aa416915cd6ec9d62');
const { placement, paving } = JSON.parse(gunzipSync(source));
const scope = { seed, generator: 'mythwrought-world-ascension-v120', site: 'civ:surface-v1:-1828312652:2:0' };
assert.deepEqual(villagePlacementStageScope(placement), scope);
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
const placementDigest = '6f1fa3b8a9a87c508892caeb0ba228908391a01364bb09d181bff4f35e2c4f02';
const pavingDigest = '8a5c8dcc2815b6f0279da4632846d618b814896332928b191c9b59b8b3c7daa1';
assert.equal(sha(placement), placementDigest);
assert.equal(sha(paving), pavingDigest);
const beforeImage = 'de61ffe29666224285002c2204c162edf247dcd44b8d25e8acb8bfde784337f8';
const { stage: previous } = openVillagePlacementStage(paving, scope);
assert.equal(sha(JSON.stringify(previous.staged)), beforeImage);
assert.equal(previous.plots.length, 6);
assert.equal(previous.road.length, 544);
assert.ok(previous.road.some(({ at }) => at.every((value, axis) => value === anchor[axis])));

const pins = await openPinnedBuilderSources(resolve(builder));
const original = pins.sources.get(canonicalId);
assert.equal(original.version, sourceVersion);
assert.equal(original.sourceBlob, producer);
assert.equal(pins.git('rev-parse', pins.builderHead + ':' + original.sourcePath), producer);
const { blueprint } = await readPinnedBlueprint(pins.inherited, original);
const builderModule = path => import(pathToFileURL(resolve(builder, path)));
const [{ createHearthFixtureContract }, { planBuildingPlacement }, { auditM1PhysicalSources },
  { hearthsDoorCrossing }] = await Promise.all([
  builderModule('tools/building-pool/fixture-placement-contracts.mjs'),
  builderModule('src/building-pool/unified/placement.mjs'),
  builderModule('src/building-pool/roadmap-1a/m1-physical-sources.mjs'),
  builderModule('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
]);
const { overlay, overrides } = nativeHearthOverlay(blueprint, { buildHearthsDoorSuccessor, auditM1PhysicalSources });
const contract = createHearthFixtureContract(blueprint, { sourceVersion, turns, maxFoundationCells: 624 });
assert.deepEqual(contract.dimensions, [12, 11, 13]);
assert.equal(contract.setbacks, 1);
assert.equal(contract.foundations.length, 156);
assert.deepEqual(overrides, [[558, { variant: 'ledger-service' }], [561, { variant: 'ashstone-bake-oven' }]]);
const bounds = settlementFootprintBounds({ width: 12, depth: 13 }, pose);

const { admissions } = JSON.parse(gunzipSync(await readFile(new URL(
  '../../assets/civilization/ordinary-desert-production/production-approvals.json.gz', import.meta.url))));
assert.ok(admissions.some(row=>row.canonicalId===canonicalId&&row.sourceVersion===sourceVersion));
const reserved = new Set(JSON.parse(previous.staged.base[0]).edits.map(([x, , z]) => x + ',' + z));
for (const { at: [x, , z] } of previous.road) reserved.add(x + ',' + z);
for (const plot of previous.plots) {
  const row = admissions.find(entry => entry.canonicalId === plot.canonicalId && entry.sourceVersion === plot.sourceVersion);
  assert.ok(row, 'An existing plot lost its exact approved placement contract');
  const [width, , depth] = row.placement.dimensions;
  const { min, max } = settlementFootprintBounds({ width, depth }, plot), pad = row.placement.setbacks;
  for (let x = min[0] - pad; x < max[0] + pad; x++)
    for (let z = min[1] - pad; z < max[1] + pad; z++) reserved.add(x + ',' + z);
}
assert.equal(reserved.size, 7515);
const isReserved = (x, z) => reserved.has(x + ',' + z) || !settlementRegionContains(2, 0, x, z);
const reservedAt = (x, _y, z) => isReserved(x, z);
let site;
const storageSource = await import('./village-plot-replay.mjs');
await storageSource.inspectSavedVillageStage(paving, world => {
  site = discoverProceduralSettlementSite(world, 2, 0);
  assert.equal(site?.id, scope.site);
  assert.equal(site.classification, 'village');
  assert.equal(site.biome, 'temperate');
});

const result=await storageSource.inspectSavedVillageStage(paving,world=>{
 const baseline=JSON.stringify([world.save(),world.pack2Snapshot()]);
 let writes=0;
 const opts={world,site,contract,pose,planBuildingPlacement,reservedAt,isCurrent:()=>true};
 const planned=inspectAuthoredSetbackTrim(opts);assert.ok(planned.ok,planned.reason);
 const own=Object.getOwnPropertyDescriptor(world,'set'), stock=world.set;
 world.set=(...args)=>{writes++;return writes===2?false:stock.apply(world,args);};
 try {assert.deepEqual(planned.apply(),{ok:false,reason:'authored-setback-rolled-back'});}
 finally {if(own)Object.defineProperty(world,'set',own);else delete world.set;}
 assert.equal(writes,3,'attempted exact second cut then reverted real first cut');
 assert.equal(JSON.stringify([world.save(),world.pack2Snapshot()]),baseline,'interrupted receiver left identical native before');
 let late=false;
 const lateOwnership=inspectAuthoredSetbackTrim({...opts,reservedAt:(x,y,z)=>reservedAt(x,y,z)||(late&&x===2000&&z===327)});
 assert.ok(lateOwnership.ok,lateOwnership.reason);late=true;
 assert.deepEqual(lateOwnership.apply(),{ok:false,reason:'protected-authored-setback-at-write',at:[2000,9,327]});
 assert.equal(JSON.stringify([world.save(),world.pack2Snapshot()]),baseline);
 const stale=inspectAuthoredSetbackTrim({...opts,world});assert.ok(stale.ok,stale.reason);
 markMobSourceMutation(world);
 assert.deepEqual(stale.apply(),{ok:false,reason:'stale-authored-setback'});
 assert.equal(JSON.stringify([world.save(),world.pack2Snapshot()]),baseline);
 const unrelated=inspectAuthoredSetbackTrim({...opts,world,pose:{...pose,origin:[1990,11,329]}});
 assert.equal(unrelated.ok,false);
 return {rollback:'native first cut reverted exact before',writes,lateOwnerNeighborRefused:true,stale:'wrong epoch refused before write',unrelated:unrelated.reason,ownerImageUnchanged:true};
},{allowCompactPack1:true});
await writeFile(output,JSON.stringify({scope,beforeImage,placementDigest,pavingDigest,result,milliseconds:Math.round(performance.now()-start)},null,2)+'\n',{flag:'wx'});
console.log(result);
