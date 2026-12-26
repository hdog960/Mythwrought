// Explicit offline control. Read only genuine, pre-placement storage from
// admitted native pairs. Never issue a placement or an owner clearance.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {openPinnedBuilderSources,readPinnedBlueprint} from './pinned-builder-sources.mjs';
import {generalStoreSources,prepareReviewedGeneralStore,reviewedGeneralStorePlacement} from '../../src/civilization/original-general-store.mjs';
import {consecutiveVillageRoadStages,openVillagePlacementStage,villagePlacementStageScope} from '../../src/civilization/placement-stage.mjs';
import {openM2World,planM2WorldChoice} from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import {readVillagePlacementSave} from '../../src/civilization/placement-save-repair.mjs';
import {storageForVillageImage} from './village-plot-replay.mjs';
import {mountSettlementConstruction} from '../../src/civilization/settlement-materializer.mjs';
import {discoverProceduralSettlementSite,readSettlementPlotBearing,settlementRegionContains} from '../../src/civilization/site-discovery.mjs';
import {scanVillageBearingTerrain,rankExactVillageFoundationCenters} from '../../src/civilization/settlement-foundation-centers.mjs';
import {observeBearing,emptyTerrainResult} from './empty-terrain-survey.mjs';

const builder=process.argv[2];
assert(builder,'Pass the clean pinned Builder directory');
const {inherited,sources}=await openPinnedBuilderSources(builder);
const {createTradeFixtureContract}=await import(pathToFileURL(resolve(builder,'tools/building-pool/fixture-placement-contracts.mjs')));
const row=generalStoreSources.find(s=>s.canonicalId==='r2:tailor:snow:medium:02');
const {blueprint}=await readPinnedBlueprint(inherited,sources.get(row.canonicalId));
assert(await prepareReviewedGeneralStore(blueprint,row.sourceVersion));
const stock=createTradeFixtureContract(blueprint,{sourceVersion:row.sourceVersion,turns:0,
  maxFoundationCells:4*blueprint.voxels.filter(v=>v.kind==='foundation').length});
const contract=await reviewedGeneralStorePlacement(blueprint,row.sourceVersion,stock);
const sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(sha(JSON.stringify(contract)),row.placementSha256);
const base='docs/developer-checkpoints/evidence/';
function read(path,pin){
  const bytes=readFileSync(base+path);
  assert.equal(sha(bytes),pin);
  return JSON.parse(bytes);
}
const first='2026-12-25/claude-eight-tailors/hailweft-job-ready/site-1/';
const report=read(first+'native-report.json','8ffd25ebace354138cae37e927071eb8929f2faa1d3fe83081035f2e79a72f4f');
const pair=read(first+'native-pair.json','08a5270746e6216716755684e818d64d428ca7f4604d96006ea769b78a9df86c');
const [result]=report.results;
assert.deepEqual([result.sourceVersion,result.state,result.accepted.stageSha256,result.accepted.pavedStageSha256],
  [row.sourceVersion,'native-placement',sha(pair.placement),sha(pair.paving)]);
function check({placement,paving},region,positive){
  const start=performance.now();
  const scope=villagePlacementStageScope(placement),{seed}=scope;
  assert(consecutiveVillageRoadStages(placement,paving,scope));
  const {before}=openVillagePlacementStage(placement,scope).stage;
  const storage=storageForVillageImage(seed,before);
  const {world,source}=openM2World(storage,planM2WorldChoice(String(seed)));
  assert.equal(source,'primary');
  assert.equal(world.save().edits.length,0);
  const site=discoverProceduralSettlementSite(world,...region);
  assert.deepEqual([site.biome,site.classification],['snow','village']);
  if(positive)assert.deepEqual(site,report.site);
  const reach=report.terrainReach, survey=positive?{...site,center:[report.terrainCenter[0],site.center[1],report.terrainCenter[1]]}:site;
  mountSettlementConstruction(world,storage,{allowCompactPack1:true,includePack3:false});
  const observed=observeBearing(survey,reach,(x,z)=>readSettlementPlotBearing(world,x,z,site.biome));
  const steps=scanVillageBearingTerrain(world,survey,observed.read,()=>performance.now()-start<90000,reach);
  let next;do{next=steps.next();}while(!next.done);
  const terrain=next.value;
  assert(terrain,'survey deadline');
  const outside=(x,z)=>!settlementRegionContains(...region,x,z);
  const rank=reserved=>rankExactVillageFoundationCenters(survey,contract,terrain,reserved,[],reach,false);
  const centers=rank(outside);
  if(positive){
    assert.equal(centers.length,result.centers);
    assert.deepEqual([centers[0][0],centers[0][2]],report.terrainCenter);
    // Refusal control using the real mounted lot bounds as a reserved rectangle.
    const [x,,z]=result.accepted.origin,[w,,d]=contract.dimensions;
    const held=(a,b)=>outside(a,b)||a>=x&&a<x+w&&b>=z&&b<z+d;
    assert.equal(rank(held).length,0);
    const flat=observed.explain(terrain,contract,reach,held);
    assert.equal(flat.reason,'all-dry-centers-reserved');
    console.log('same original and reserved control',centers,flat.dry);
  }else{
    assert.equal(centers.length,0);
    const t=performance.now(),flat=observed.explain(terrain,contract,reach,outside);
    const refusal=emptyTerrainResult(flat);
    assert.deepEqual([refusal.state,refusal.reason,flat.windows,flat.dry,flat.best.absent,flat.best.counts.noBearing],
      ['terrain-refusal','no-complete-dry-bearing',6799,0,30,30]);
    assert.equal(emptyTerrainResult(flat,{entered:true,deadline:true,parcels:0}).reason,'hill-deadline');
    console.log('real no-window control',JSON.stringify(refusal),'diagnosis ms',performance.now()-t);
  }
  assert.deepEqual(readVillagePlacementSave(storage,seed,{includePack3:true}),before);
  console.log('unchanged banks',site.id,'ms',performance.now()-start);
}
check(pair,[-5,-2],true);
// #555 holds an independent untouched v120 initial image for seed 27611.
// Read the Snow region from that world. None of the later building is used.
const pin='ddb49d67b0fa2c5633f4459e1045a27f43011914dfcfc3075429e3b4682601be';
check(read('2026-12-26/basaltcut-butcher-catalog-555/artifacts/'+pin,pin),[-2,0],false);
