import {rankOrdinaryHillParcels,rankNativeLotShortlist} from './rank-ordinary-hill-parcels.mjs';
import {prepareStockShopPreflight,registeredShopNeedsStockPreflight} from './stock-shop-preflight.mjs';
import {chooseInstitutionHillBase} from '../../src/civilization/institution-hill-base-pick.mjs';

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {openPinnedBuilderSources,readPinnedBlueprint} from './pinned-builder-sources.mjs';
import {generalStoreSources,prepareReviewedGeneralStore,reviewedGeneralStorePlacement} from '../../src/civilization/original-general-store.mjs';
import {digest,nativeOwnerGeometry,createPrestigeOwnerIndex} from './prestige-owner-claims.mjs';
import {openVillagePlacementStage,villagePlacementStageScope} from '../../src/civilization/placement-stage.mjs';
import {openM2World,planM2WorldChoice} from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import {readVillagePlacementSave} from '../../src/civilization/placement-save-repair.mjs';
import {storageForVillageImage} from './village-plot-replay.mjs';
import {mountSettlementConstruction} from '../../src/civilization/settlement-materializer.mjs';
import {discoverProceduralSettlementSite,readSettlementPlotBearing,settlementRegionContains} from '../../src/civilization/site-discovery.mjs';
import {scanVillageBearingTerrain} from '../../src/civilization/settlement-foundation-centers.mjs';

const [builder,path='docs/developer-checkpoints/evidence/2026-12-26/rimebarrow-butcher-catalog-557/artifacts/d245f7817900c8ab8b5d9bfe43aa0ff9f67a638f644ac03117b44d5a08d30049']=process.argv.slice(2);
const bytes=readFileSync(path);
assert.equal(digest(bytes),'d245f7817900c8ab8b5d9bfe43aa0ff9f67a638f644ac03117b44d5a08d30049');
const pair=JSON.parse(bytes);
const {sources,inherited}=await openPinnedBuilderSources(builder);
const {createTradeFixtureContract}=await import(pathToFileURL(resolve(builder,'tools/building-pool/fixture-placement-contracts.mjs')));
const {createPlacementContract}=await import(pathToFileURL(resolve(builder,'src/building-pool/unified/placement.mjs')));
const rows=[],sourcePreflights=[];
for(const key of ['rimebarrow','winterthread','ironrime']){
  const source=generalStoreSources.find(s=>s.key===key);
  const {canonicalId,sourceVersion}=source;
  const {blueprint}=await readPinnedBlueprint(inherited,sources.get(canonicalId));
  assert(await prepareReviewedGeneralStore(blueprint,sourceVersion));
  const stock=createTradeFixtureContract(blueprint,{sourceVersion,turns:0,
    maxFoundationCells:4*blueprint.voxels.filter(v=>v.kind==='foundation').length});
  const contract=await reviewedGeneralStorePlacement(blueprint,sourceVersion,stock,createPlacementContract);
  assert.equal(digest(JSON.stringify(contract)),source.placementSha256);
  rows.push({source,contract});
  if(registeredShopNeedsStockPreflight(source))sourcePreflights.push(await prepareStockShopPreflight({source,contract,blueprint}));
}
// Full road including the two approach endpoints in #557 second-root-owner.json.
const geometry=nativeOwnerGeometry(pair,rows[0].contract,[[-1152,8,279],[-1153,8,279],[-1154,8,279],[-1151,9,279],[-1155,9,279]]);
assert.equal(digest(JSON.stringify(geometry)),'2879320ac14cabd1fe00848d25284518a697decc43477368f8dbe3884033fd75');

const scope=villagePlacementStageScope(pair.placement);
const {seed}=scope, region=[-2,0];
const {before}=openVillagePlacementStage(pair.placement,scope).stage;
const storage=storageForVillageImage(seed,before);
const t0=performance.now();
const {world,source}=openM2World(storage,planM2WorldChoice(String(seed)));
assert.equal(source,'primary');
assert.equal(world.save().edits.length,0);
const site=discoverProceduralSettlementSite(world,...region);
assert.equal(site.id,scope.site);
mountSettlementConstruction(world,storage,{allowCompactPack1:true,includePack3:false});
const saved=()=>readVillagePlacementSave(storage,seed,{includePack3:Object.hasOwn(before,'pack3'),
  includeConstructionFence:Object.hasOwn(before,'constructionFence')});
assert.deepEqual(saved(),before);
console.log('Opened archived before-image ms',Math.round(performance.now()-t0),site.id,site.biome,site.classification,site.center);

// Controlled reservation, using the actual plot and the complete archived road course.
const queueRevision=1048;
const snapshot={schema:'mythwrought.local-claim-snapshot.v1',queueRevision,claims:[],unknown:[],
  reservations:[{...geometry,stage:'reserved'}]};
const snapshotBytes=Buffer.from(JSON.stringify(snapshot)),archiveBytes=Buffer.from('[]');
const live={queueRevision,snapshotBytes,archiveBytes,held:[]};
const owners=createPrestigeOwnerIndex({ownerSnapshot:snapshot,queueRevision}).forSeed(seed);
const center=[geometry.origin[0]+17,geometry.origin[2]+18],reach=106;
const options={region,reach,center,owners,readLive:()=>live,deadline:t0+90000,sourcePreflights};

const begin=performance.now();
const batch=rankNativeLotShortlist(world,rows,options);
const independent=performance.now();
assert.equal(batch.tables,1);
assert.equal(batch.grantsPlacementAuthority,false);
assert.equal(batch.site,scope.site);
assert.equal(batch.results.length,rows.length);
for(const [i,{source:s,contract:c}] of rows.entries()){
  const scan=scanVillageBearingTerrain(world,{...site,center:[center[0],site.center[1],center[1]]},
    (x,z)=>readSettlementPlotBearing(world,x,z,site.biome),()=>performance.now()<options.deadline,reach);
  let step;
  do {step=scan.next();} while(!step.done);
  const single=rankOrdinaryHillParcels(world,site,c,step.value,{owners,queueRevision,
    isReserved:(x,z)=>!settlementRegionContains(...region,x,z),current:()=>performance.now()<options.deadline,screenPose:sourcePreflights.find(p=>p.source===s.canonicalId)?.screenPose});
  const {canonicalId,sourceVersion,placementSha256,poses,...rest}=batch.results[i];
  console.log(canonicalId,c.dimensions,'poses',poses.length,'candidates',rest.candidates,rest.refusals,
    'first',poses[0]?.origin,poses[0]?.offset);
  assert.deepEqual([canonicalId,sourceVersion,placementSha256],[s.canonicalId,s.sourceVersion,s.placementSha256]);
  assert.deepEqual({...rest,poses:poses.map(({origin,offset,...pose})=>pose)},single);
  assert(rest.refusals.owned>0);
  for(const {center:[x,,z],turns,origin:[a,y,b],offset} of poses){
    const [w,,d]=c.dimensions,[width,depth]=turns%2?[d,w]:[w,d];
    assert.deepEqual([a,b],[x-Math.floor(width/2),z-Math.floor(depth/2)]);
    assert(!owners.intersects(a,b,a+width,b+depth));
    const base=chooseInstitutionHillBase(step.value,{x:a,z:b,width,depth,
      preferredBaseY:step.value.top[(z-step.value.startZ)*step.value.size+x-step.value.startX]+1,permitSparse:true});
    assert.equal(y,base.baseY);
    assert.deepEqual(offset,[a&15,b&15]);
  }
}
console.log('Shared ms',Math.round(independent-begin),'independent ms',Math.round(performance.now()-independent));
assert(batch.results.every(row=>row.poses.length&&row.refusals.landmark));
assert(geometry.road.every(([x,,z])=>owners.occupied(x,z)));
assert.equal(owners.review(geometry).state,'owner-overlap');
const refuse=(change,pattern,inputs=rows)=>assert.throws(()=>rankNativeLotShortlist(world,inputs,
  {...options,...change}),pattern);
for(const replacement of [{queueRevision:queueRevision+1},{snapshotBytes:Buffer.from('{}')},
  {archiveBytes:Buffer.from('[{}]')}]){
  refuse({readLive:()=>({...live,...replacement})},/Stale owner/);
}
refuse({readLive:()=>({...live,held:[{bounds:[4,4,3,3]}]})},/Invalid reserved/);
refuse({deadline:0},/deadline/);
const wrong=structuredClone(rows);
wrong[1].contract.dimensions[0]++;
refuse({},/Changed placement|Changed stock preflight binding/,wrong);
for(const changed of [{settlement:'town'},{biome:'desert'}]){
  const other=structuredClone(rows);
  Object.assign(other[1].source,changed);
  refuse({},/Different native|Changed stock preflight class/,other);
}
let reads=0;
refuse({reach:32,readLive:()=>++reads===rows.length+2?
  {...live,held:[{bounds:[-1153,279,-1152,280]}]}:live},/Reserved lots changed/);
assert.equal(reads,rows.length+2);
reads=0;
refuse({reach:32,readLive:()=>++reads===3?{...live,snapshotBytes:Buffer.from('{}')}:live},/Stale owner/);
// A changed observation in a read-only test wrapper must cancel the batch.
let changed=false;
const observed=Object.create(world,{save:{value:()=>changed?{...world.save(),changed}:world.save()}});
assert.throws(()=>rankNativeLotShortlist(observed,rows,{...options,readLive:()=>{changed=true;return live;}}),
  /world changed/);
console.log('PASS all five archived road columns, exact bases, late snapshot drift, changed world');
assert.deepEqual(saved(),before);
console.log('PASS stock parity, owner footprint and roads, stale revision and both files, changed lot at return,',
  'class, biome, contract, deadline and unchanged before-image. Controlled reservation only.');
