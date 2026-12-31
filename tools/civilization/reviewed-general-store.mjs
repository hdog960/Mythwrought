import assert from 'node:assert/strict';import {createHash} from 'node:crypto';
import {generalStoreSources,prepareReviewedGeneralStore,reviewedShopCategory} from '../../src/civilization/original-general-store.mjs';
import {villagePlacementStageScope,openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {checkKnownColdCustody} from '../../tests/helpers/civ-prestige-known-cold-custody.mjs';
import {physicalRegionAt} from '../../src/world-height.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex'),hash=x=>sha(JSON.stringify(x)),pin=/^[a-f0-9]{64}$/;
const baseCanonical=raw=>{const v=JSON.parse(raw);return {...v,edits:[...v.edits].sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]||a[3]-b[3])};};
export async function verifyReviewedGeneralStore({entry,prefab,sites,artifacts,readArtifact}){
 const source=generalStoreSources.find(s=>s.canonicalId===entry.canonicalId&&s.sourceVersion===entry.sourceVersion);assert(source);if(source.category==='tailor'&&source.finiteDelivery){const {verifyReviewedTailor}=await import('./reviewed-tailor.mjs');return verifyReviewedTailor({entry,prefab,sites,artifacts,readArtifact});}const occupation=source.occupation??'shopkeeper';assert.deepEqual([entry.biome,entry.role,entry.classes],[source.biome,occupation,[source.settlement??'village']]);assert.equal(hash(entry.placement),source.placementSha256);
 assert.equal(prefab.subject.role,occupation);assert.equal(prefab.evidence.authoredRole.artifactSha256,source.payloadSha256??source.sourceVersion);
 assert(sites.length===2&&new Set(sites.map(s=>s.scope.seed)).size===2&&artifacts?.length===2);
 const result=await verifyStoreSites({source,sites,artifacts,readArtifact});
 assert(result.length===8||source.paired&&["cragberry-east-gate","maplebrook-crossway"].includes(source.key)&&result.length===12);if(entry.canonicalId==="r2:potion-shop:enchanted-forest:medium:02"&&entry.sourceVersion==="b0b3e4435503baa6ad4e100da30dcaa6f7dba0dccae2939fcb152eb80b9c0b6e"){const {verifyMossvialRetainedVisuals}=await import("./reviewed-mossvial-retained-visuals.mjs");result.push(...await verifyMossvialRetainedVisuals({entry,prefab,sites,artifacts,readArtifact}));}if(entry.canonicalId==="r2:potion-shop:snow:small:02"&&entry.sourceVersion==="2ac6c77567d189fa4d1ee0ae6534c046e1a310069d897f06ea67a0993660d120"){const {verifyFrostmistVisuals}=await import("./reviewed-frostmist-visuals.mjs");result.push(...await verifyFrostmistVisuals({entry,prefab,sites,artifacts,readArtifact}));}if(entry.canonicalId==="r2:magic-shop:temperate:medium:01"&&entry.sourceVersion==="c5eed2cf34b7b88cff95f8bc8b50ccf3f203e3eb0928738b21b33693fc6cfb8c"){const {verifyAlderstarVisuals}=await import("./reviewed-alderstar-visuals.mjs");result.push(...await verifyAlderstarVisuals({entry,prefab,sites,artifacts,readArtifact}));}if(entry.canonicalId==="r2:potion-shop:mountain:medium:01"&&entry.sourceVersion==="2f1c6a4883e8f43072ddf62c02462e01088dadc5579204e92ad8eaf8ac94d96b"){const {verifyGranitevialVisuals}=await import("./reviewed-granitevial-visuals.mjs");result.push(...await verifyGranitevialVisuals({entry,prefab,sites,artifacts,readArtifact}));}if(entry.canonicalId==="r2:tailor:mountain:small:02"&&entry.sourceVersion==="d6f33d36f91781b6944ffae574fabb36ddd8f33779bf7542e237ab3abc30cc95"){const {verifyRimstitchVisuals}=await import("./reviewed-rimstitch-visuals.mjs");result.push(...await verifyRimstitchVisuals({entry,prefab,sites,artifacts,readArtifact}));}if(entry.canonicalId==="r2:tailor:mountain:medium:01"&&entry.sourceVersion==="7fab3091f79d3946e1f8f7dfd081ffdbd471f2bba7184e91c9f17f424dea788b"){const {verifyCliffseamVisuals}=await import("./reviewed-cliffseam-visuals.mjs");result.push(...await verifyCliffseamVisuals({entry,prefab,sites,artifacts,readArtifact}));}if(entry.canonicalId==="r2:tailor:temperate:medium:04"&&entry.sourceVersion==="7e245589db6538f2687554b9d431eb32e42ae7ef1c0e8fbcd9e5079ecd64e02b"){const {verifyLarkspindleVisuals}=await import("./reviewed-larkspindle-visuals.mjs");result.push(...await verifyLarkspindleVisuals({entry,prefab,sites,artifacts,readArtifact}));}if(entry.canonicalId==='r2:magic-shop:snow:small:03'&&entry.sourceVersion==='931ccd1ccde007fefb7d1345eb7bd2f4b719b47a0a6a5ac8949ac74ca3e01734'){const {verifyStarfrostVisuals}=await import('./reviewed-starfrost-visuals.mjs');result.push(...await verifyStarfrostVisuals({entry,prefab,sites,artifacts,readArtifact}));}if(entry.canonicalId==='r2:magic-shop:temperate:small:04'&&entry.sourceVersion==='9414af072cd4504df40ca4c88b7ef5bd6fd2a5bf2779ae08b93efcc18486f088'){const {verifyStarlingVisuals}=await import('./reviewed-starling-visuals.mjs');result.push(...await verifyStarlingVisuals({entry,prefab,sites,artifacts,readArtifact}));}if(entry.canonicalId==='r2:magic-shop:enchanted-forest:medium:02'&&entry.sourceVersion==='2dbbf010d52bfd646757fbca30ba9200a1db1922f7d7272283510c2370927602'){const {verifyMoonspindleVisuals}=await import('./reviewed-moonspindle-visuals.mjs');result.push(...await verifyMoonspindleVisuals({entry,sites,artifacts,readArtifact}));}if(entry.canonicalId==='r2:potion-shop:temperate:small:04'&&entry.sourceVersion==='4fbc3f4959dc619cc28e511930f0969e9843c029bc0ef38fe58818e5806385d4'){const {verifyMintglassVisuals}=await import('./reviewed-mintglass-visuals.mjs');result.push(...await verifyMintglassVisuals({entry,sites,artifacts,readArtifact}));}if(entry.canonicalId==='r2:potion-shop:desert:medium:02'&&entry.sourceVersion==='5efb3765e94c69ca743e872324bb1f7e69205e9cd6ed1ec635662aa488282732'){const {verifyAmberstillVisuals}=await import('./reviewed-amberstill-visuals.mjs');result.push(...await verifyAmberstillVisuals({entry,sites,artifacts,readArtifact}));}if(entry.canonicalId==='r2:potion-shop:snow:medium:01'&&entry.sourceVersion==='d75bf103145a8029c54834975174c25193c36099257a4f0c6e56ffbb5850bed2'){const {verifyFrostglassRepair158}=await import('./reviewed-frostglass-repair158.mjs');result.push(...await verifyFrostglassRepair158({entry,sites,artifacts,readArtifact}));}if(entry.canonicalId==='r2:jeweler:desert:medium:01'&&entry.sourceVersion==='fae6ca6644d59d0a7cca510470f029b4bedafafd8da5d705b93e650dbbe0efbf'){const {verifySandglassEnvelopeVisuals}=await import('./reviewed-sandglass-envelope-visuals.mjs');result.push(...await verifySandglassEnvelopeVisuals({entry,sites,artifacts,readArtifact}));}if(entry.canonicalId==='r2:potion-shop:snow:small:01'&&entry.sourceVersion==='fd5b68dd0372e589f131829f1e9e34cef2a9d1b1f485084cb0fcbc3ecc820720'){const {verifyWhitecapStrictVisuals}=await import('./reviewed-whitecap-strict-visuals.mjs');result.push(...await verifyWhitecapStrictVisuals({entry,sites,artifacts,readArtifact}));}if(entry.canonicalId==='r2:magic-shop:temperate:small:01'&&entry.sourceVersion==='9ed731461bcca060ddde44da3fcd7c91ac1f020690036f4de3e1262f7819992d'){const {verifyWillowmereStrictVisuals}=await import('./reviewed-willowmere-strict-visuals.mjs');result.push(...await verifyWillowmereStrictVisuals({entry,sites,artifacts,readArtifact}));}if(entry.canonicalId==='r2:magic-shop:enchanted-forest:small:01'&&entry.sourceVersion==='7d0654b935e4c77cce52ba4b60fe5f26738de54a4e6c82ce9bb84ee3de989e73'){const {verifyStarbarkStrictVisuals}=await import('./reviewed-starbark-strict-visuals.mjs');result.push(...await verifyStarbarkStrictVisuals({entry,sites,artifacts,readArtifact}));}if(entry.canonicalId==='r2:jeweler:desert:small:04'&&entry.sourceVersion==='04e84f315eb4e41725976ea701e5d233334b0f013791aa0007b46060ab503e60'){const {verifySaffronStrictVisuals}=await import('./reviewed-saffron-strict-visuals.mjs');result.push(...await verifySaffronStrictVisuals({entry,sites,artifacts,readArtifact}));}if(entry.canonicalId==='r2:potion-shop:temperate:medium:01'&&entry.sourceVersion==='5e53c5686f3daef2badfeb0e379a457d14f2aceee3ad73f5f186ae8bd98312b1'){const {verifyThistlefordStrictVisuals}=await import('./reviewed-thistleford-strict-visuals.mjs');result.push(...await verifyThistlefordStrictVisuals({entry,sites,artifacts,readArtifact}));}if(entry.canonicalId==='r2:tailor:enchanted-forest:large:01'&&entry.sourceVersion==='4069c2fbd7b5528b4a449a63a88d0b2457513fbb48d66a45e3f5b3c0d6648500'){const {verifyThornweaveDirect}=await import('./reviewed-thornweave-direct.mjs');for(const p of await verifyThornweaveDirect({entry,sites,artifacts,readArtifact}))if(!result.includes(p))result.push(p);}if(entry.canonicalId==='r2:tailor:snow:medium:02'&&entry.sourceVersion==='2508cea7ccd6d1c4905e0b910a4a9da1d1ef5aa7db10f50b421bde8da3bd6a63'){const {verifyHailweftDirect}=await import('./reviewed-hailweft-direct.mjs');for(const p of await verifyHailweftDirect({entry,sites,artifacts,readArtifact}))if(!result.includes(p))result.push(p);}return result;
}
/** The same checks for one installed site: job readiness only. It approves no catalog entry; that still takes both sites above. */
export async function verifyReviewedGeneralStoreJob({canonicalId,sourceVersion,site,artifact,readArtifact,historicalSundriedRecovery}){
 const source=generalStoreSources.find(s=>s.canonicalId===canonicalId&&s.sourceVersion===sourceVersion);assert(source&&canonicalId.split(':')[1]===reviewedShopCategory(source));
 return verifyStoreSites({source,sites:[site],artifacts:[artifact],readArtifact,historicalSundriedRecovery});
}
/** The wing one standing customer can see whole: a compact shop counts in full, a long one by the third behind its west or north entrance. */
export const storefrontRows=(source,bp)=>{const wing=source.frontWing??(['dunequill-split-souk','sunquill'].includes(source.key)?'west':undefined);
 return wing==='west'?bp.voxels.filter(p=>p.x<=Math.floor(source.extents.x/3)):wing==='north'?bp.voxels.filter(p=>p.z<=Math.floor(source.extents.z/3)):bp.voxels;};
/** A single-door shop's authored walk from just inside the door to its public counter cell. */
const exchanges=['highcrag-exchange','sunveil-exchange','sunveil-exchange-medium','highcrag-exchange-medium'];
export const customerCourse=source=>source.customerCourse?source.customerCourse:source.key==='miragescript'?[...Array.from({length:12},(_,z)=>[10,2,z+1]),[11,2,12]]:
 exchanges.includes(source.key)?[0,1,2].map(step=>[source.publicCell[0]-2+step,2,1]).concat([source.publicCell]):[[6,2,1],[6,2,2],[6,2,3],[6,2,4]];
// Original goods stands, seats and tables beyond the counter and shelves, checked in the warm and the cold world.
const stands={'pack4:057':170,'pack4:058':171,'pack4:059':172};
const storageRoles={'maplebrook-crossway':['storage'],'dunequill-split-souk':['display-table','display-crate','dispatch-crate'],'sunveil-exchange':[undefined],
 'sunveil-exchange-medium':[undefined],'highcrag-exchange-medium':[undefined],
 miragescript:['protected-manuscript-stock','shaded-reader-seat'],sunquill:['reading-table','reading-bench','archive-stock']};
const storageCounts={'sunveil-exchange':4,'sunveil-exchange-medium':4,'highcrag-exchange-medium':4,miragescript:5};
export const storageStands=(source,bp)=>storageRoles[source.key]?bp.voxels.filter(v=>Object.hasOwn(stands,v.material)&&storageRoles[source.key].includes(v.role)):[];
function registeredWorker({workerId, role, station}, w) {
  assert.equal(w.id, workerId);
  assert.deepEqual([w.registrationRevision, w.placementRevision, w.intent, w.actor?.grounded], [1, 1, role.intents.rest[0], true]);
  assert(w.completedCycles >= 1 && Math.hypot(w.actor.position[0] - station[0], w.actor.position[2] - station[2]) <= .18 &&
    Math.abs(w.actor.position[1] - station[1]) <= .025);
}
function registeredCustomer({scope, counter}, p) {
  assert(p.onGround && !p.creative && p.seed === scope.seed && Math.floor(p.x) === counter[0] &&
    Math.floor(p.z) === counter[2] && Math.abs(p.feet - counter[1]) <= .025);
}
export function verifyRegisteredShopCounter(service, w, p) {
  registeredWorker(service, w);
  registeredCustomer(service, p);
}
async function verifyStoreSites({source,sites,artifacts,readArtifact,historicalSundriedRecovery}){
 const read=async k=>{assert.match(k??'',pin);const b=await readArtifact(k);assert(b&&sha(b)===k,'wrong merchant evidence '+k);return Buffer.from(b);},open=async k=>JSON.parse(await read(k));
 const bp=await open(source.payloadSha256??source.sourceVersion),prepared=await prepareReviewedGeneralStore(bp,source.sourceVersion);assert(prepared);const role=prepared.role,result=[];
 for(const site of sites){
  const {scope:s,evidence:e}=site,a=artifacts.find(x=>x.site===s.site);assert(a);assert.deepEqual([s.classification,s.biome,s.turns,s.placementAuthority,s.servicePath],[source.settlement??'village',source.biome,0,'ordinary','ordinary']);
  const native=await open(e.bearing.artifactSha256),n=native.results.find(x=>x.canonicalId===source.canonicalId);assert.equal(e.road.artifactSha256,e.bearing.artifactSha256);assert(native.saveUnchanged&&n.state==='native-placement'&&n.accepted.interiors.publicCourse.forward.ok&&n.accepted.interiors.publicCourse.reverse.ok);assert.deepEqual([native.site.id,native.seed,native.generator,n.sourceVersion,n.accepted.origin,n.accepted.turns,n.accepted.stageSha256,n.accepted.pavedStageSha256],[s.site,s.seed,s.generator,source.sourceVersion,s.origin,s.turns,s.placementSha256,s.pavingSha256]);
  const pair=await open(a.pairSha256),scope=villagePlacementStageScope(pair.placement);assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));const P=openVillagePlacementStage(pair.placement,scope).stage,R=openVillagePlacementStage(pair.paving,scope).stage,plot=P.plots[0];assert.deepEqual([P.plots,R.plots,scope.site,scope.seed,scope.generator,plot.canonicalId,plot.sourceVersion,plot.origin,plot.turns],[ [plot],[plot],s.site,s.seed,s.generator,source.canonicalId,source.sourceVersion,s.origin,s.turns]);assert.deepEqual([sha(pair.placement),sha(pair.paving)],[s.placementSha256,s.pavingSha256]);
  const reportPin=e.gameplay.artifactSha256,r=await open(reportPin);assert.deepEqual([e.settingsSave.artifactSha256,e.offlineRecovery.artifactSha256],[reportPin,reportPin]);assert.deepEqual([r.scope,r.plot,r.pairSha256,r.reportPin,r.manifestSha256,r.candidateOnly,r.installed,r.verified,r.admitted,r.errors],[scope,plot,a.pairSha256,e.bearing.artifactSha256,s.runtimeDependenciesSha256,true,true,true,false,[]]);await read(s.runtimeDependenciesSha256);
  const offset=([x,y,z])=>[x+plot.origin[0],y+plot.origin[1],z+plot.origin[2]],route=role.route.map(p=>offset(p).map((n,i)=>n+(i===1?0:.5))),counter=offset(role.publicCell),station=route.at(-1),workerId=scope.site+':'+role.key+':'+role.occupation;
  const mountedRoute=n.accepted.interiors.nativeWorkday.route;
  if(source.paired){
    // Only offsets inside the exact authored three-cell doorway crossing are
    // legal. Preserve the source-cell sequence, height and all other centers.
    assert.equal(mountedRoute.length,route.length);const permitted=new Map();
    for(const door of source.paired.doors.filter(d=>!d.external)){
      const i=role.route.findIndex(p=>p.join()===door.at.join());if(i<1||i>role.route.length-2)continue;
      const axis=['north','south'].includes(door.facing)?2:0,lateral=axis===0?2:0,pts=role.route.slice(i-1,i+2);
      if(pts[0][axis]+pts[2][axis]!==2*pts[1][axis]||Math.abs(pts[0][axis]-pts[2][axis])!==2||!pts.every(p=>p[1]===door.at[1]&&p[lateral]===door.at[lateral]))continue;
      for(const k of [i-1,i,i+1])permitted.set(k,{i,lateral});
    }
    const deltas=new Map();for(const [i,p] of mountedRoute.entries()){const expected=route[i],delta=p.map((v,k)=>v-expected[k]);assert(p.every(Number.isFinite)&&p.every((v,k)=>Math.floor(v)===Math.floor(expected[k])));const rule=permitted.get(i);for(const [axis,d] of delta.entries())assert(Math.abs(d)<1e-7||rule&&axis===rule.lateral&&Math.abs(d)<=.2500001,'Unverified merchant route offset');if(rule){const d=delta[rule.lateral];if(deltas.has(rule.i))assert(Math.abs(d-deltas.get(rule.i))<1e-7,'Inconsistent three-cell doorway offset');else deltas.set(rule.i,d);}}
  }else assert.deepEqual(mountedRoute,route);
  assert.deepEqual([n.accepted.interiors.nativeWorkday.publicCell,n.accepted.interiors.nativeWorkday.fixtures],[counter,role.fixtures]);
  if(source.paired)assert(n.accepted.interiors.pairedPublicCourses?.length===2&&n.accepted.interiors.pairedPublicCourses.every(c=>c.forward.ok&&c.reverse.ok));
  const fixtures=role.fixtures.map(f=>{const at=offset(f.at);return f.block!==undefined?{at,block:f.block}:f.pack2?{at,...((source.paired||source.exactSundriedFittedRole)&&{pack2:true}),numericId:f.numericId,rotation:f.orientation,open:f.open}:f.asset.startsWith('pack5:')?{at,asset:f.asset,variant:f.variant,orientation:f.orientation,anchor:at}:{at,numericId:f.numericId,orientation:f.orientation};});
  let actualExpectedFixtures=fixtures;
  if(historicalSundriedRecovery!==undefined){
   assert.equal(source.canonicalId,'r2:potion-shop:desert:small:01');assert.equal(source.sourceVersion,'4fd75b85e1a394425dc1c17df37498afe569366025da4ecf012a513666084f4e');assert.equal(scope.seed,483343);assert.equal(scope.site,'civ:surface-v1:483343:-79:-30');assert.equal(reportPin,'0a4ecf968d5e24488dd826193ea0a605ea5e87b7ebee4b9e9bf6ec9120f8e8c9');assert.equal(historicalSundriedRecovery,'cf22448d76ecbf3c72f8138449503c98dfe8c1d741e2d707a9f77789b29668d0');const c=await open(historicalSundriedRecovery);assert(c.actualPass&&c.noPaidOrSaveReplay&&c.originClosed==='ECONNREFUSED'&&!c.refusals.length&&!c.errors.length);assert.deepEqual([c.source,c.version,c.seed,c.originalActualReportSha256,c.ledgerSha256],[source.canonicalId,source.sourceVersion,scope.seed,reportPin,a.ledgerSha256]);assert.equal(c.captures.length,3);const exactPack5=fixtures.filter(f=>f.asset?.startsWith('pack5:'));assert.equal(exactPack5.length,3);for(const [i,f] of exactPack5.entries()){const x=c.captures[i];assert.deepEqual([x.fixture.at,x.fixture.asset,x.fixture.orientation,x.fixture.variant],[f.at,f.asset,f.orientation,f.variant]);assert.deepEqual([x.actual.ray.anchor,x.actual.ray.symbolicId],[f.at,f.asset]);assert.equal(x.actual.actualSupport.symbolicId,'pack5:081');assert(x.actual.p.onGround&&!x.actual.p.creative&&x.actual.draw.pack5Drawn.includes(f.at.join(',')+'/'+f.asset+'/'+f.orientation+'/'+f.variant));assert(x.actual.draw.pending.length===0&&!x.actual.draw.graphics.lost&&!x.actual.draw.graphics.faults.length);}
   actualExpectedFixtures=fixtures.map(f=>f.asset?.startsWith('pack5:')?null:f); // Old raw absence kept; exact corrected actual evidence above is mandatory.
  }
  assert.deepEqual(r.held,{receipt:{placementSha256:s.placementSha256,pavedStageSha256:s.pavingSha256,plots:[plot]},physical:R.road.map(()=>71),fixtures:actualExpectedFixtures,owners:{base:hash(baseCanonical(R.staged.base[0])),...Object.fromEntries(Object.entries(R.staged).filter(([k])=>k!=='base').map(([k,v])=>[k,hash(v)]))}});
  // Exact source storage is part of the original shopkeeper contract, not a
  // generic visual claim. Retain physical contacts in warm and cold receipts.
  if(storageRoles[source.key]){
    const storage=storageStands(source,bp).map(v=>({at:offset([v.x,v.y,v.z]),numericId:stands[v.material],orientation:0}));
    assert.equal(storage.length,storageCounts[source.key]??3);assert.deepEqual(r.storageWarm,storage);assert.deepEqual(r.storageCold,storage);
  }
  const service={workerId,role,station,scope,counter};
  const worker=w=>registeredWorker(service,w), customer=p=>registeredCustomer(service,p);
  for(const {w,p} of [...r.warm.workers,...r.cold.workers]) verifyRegisteredShopCounter(service,w,p);
  const ledgerRaw=await read(a.ledgerSha256),doc=JSON.parse(ledgerRaw),state=JSON.parse(doc.state),receipts=doc.receipts;
  assert.deepEqual(receipts.map(({request})=>request.source),['civ:placement','civ:road','civ:merchant-offer','civ:commerce:restock',...Array(3).fill(['civ:commerce:reserve','civ:commerce:action','civ:commerce:clear']).flat(),'civ:commerce:restock']);
  const trades=receipts.filter(x=>x.request.source==='civ:commerce:action').map(x=>JSON.parse(x.outcome)),restocks=receipts.filter(x=>x.request.source==='civ:commerce:restock').map(x=>JSON.parse(x.outcome));
  assert.deepEqual(trades.map(t=>[t.kind,t.merchantId,t.itemId,t.side,t.quantity,t.totalUnits]),[['adventure-trade',source.canonicalId,source.itemId,'buy',1,120],['adventure-trade',source.canonicalId,source.itemId,'sell',1,80],['adventure-trade',source.canonicalId,source.itemId,'buy',1,120]]);
  assert.deepEqual(r.trades.map(t=>t.actual),trades);for(const t of r.trades)worker(t.worker);
  // A daily shop fills to eight and is topped back up; a workday shop receives one lot for each finished workday.
  assert.equal(restocks.length,2);const daily=source.dailyTopUp??true,[c1,c2]=restocks.map(t=>t.cycle),left=daily?8:c2-1;
  assert.deepEqual(restocks.map(t=>[t.kind,t.merchantId,t.itemId,t.quantity]),[['adventure-merchant-restock',source.canonicalId,source.itemId,daily?8:c1],['adventure-merchant-restock',source.canonicalId,source.itemId,daily?1:c2-c1]]);
  const refill=r.refills[0],movement=r.restockMovement;assert.equal(r.refills.length,1);worker(refill.worker);assert.deepEqual([refill.merchantId,refill.priorCycle,refill.cycle,refill.stock,refill.worker.completedCycles],[source.canonicalId,c1,c2,left,c2]);assert(refill.cycle>refill.priorCycle);
  assert.deepEqual([state.merchantAccount.wallet,state.merchantAccount.funds,state.merchantAccount.stock,state.merchantAccount.revision,state.merchantAccount.lastSupplyCycle,state.inventory.stock],[840,1160,left,5,refill.cycle,{[source.itemId]:1}]);
  assert(movement.walk.completed.length===2&&movement.back.completed.length===2&&movement.off.available===false&&movement.off.w.id===workerId&&movement.off.w.completedCycles>=refill.cycle&&movement.off.p.onGround&&!movement.off.p.creative);
  const departure=movement.walk.completed.at(-1).reached;assert(Math.floor(departure.x)!==counter[0]&&departure.onGround&&!departure.creative);customer(movement.back.completed.at(-1).reached);
  assert.deepEqual([r.saved,r.originClosed,r.warm.ledgerSha256,r.cold.ledgerSha256,r.cold.fromServiceWorker,r.cold.glError,r.cold.contextLost],[ 'World edits verified and saved','ECONNREFUSED',a.ledgerSha256,a.ledgerSha256,true,0,false]);assert(r.cold.startedMs>r.warm.closedMs);
  const workdays=await open(a.workdaysSha256);assert.equal(workdays.length,1);assert.deepEqual([r.warm.workdaySha256,r.cold.workdaySha256],[[sha(workdays[0])],[sha(workdays[0])]]);const work=JSON.parse(JSON.parse(workdays[0]).payload);assert.deepEqual([work.id,work.placement,work.movement.completedCycles],[workerId,s.placementSha256,refill.cycle]);assert(r.cold.workers[0].w.restored);
  if(r.catalogVisualPending===true){
    // This exact paired merchant was qualified in a sheltered paid-job run,
    // then reviewed outdoors in a separate immutable cold profile clone.
    // Never substitute the supplemental screenshot for the job evidence.
    assert(source.paired&&['cragberry-east-gate','maplebrook-crossway'].includes(source.key));assert.equal(r.jobReady,true);assert.equal(r.frontage.verified,false);
    const v=await open(a.facadeReportSha256);assert.deepEqual([v.scope,v.plot,v.jobReportSha256,v.manifestSha256,v.pairSha256,v.origin,v.visualOnly,v.verified,v.admitted,v.errors,v.held,v.exactOriginalColdLedgerSha256,v.glError,v.contextLost],[scope,plot,reportPin,r.manifestSha256,a.pairSha256,r.custody.origin,true,true,false,[],r.held,a.ledgerSha256,0,false]);
    const front=v.frontage,view=front.witness,frontRows=source.key==="cragberry-east-gate"?bp.voxels.filter(p=>p.x>=28):bp.voxels.filter(p=>p.z<=Math.floor(source.extents.z/3)),keys=[...new Set(frontRows.map(p=>physicalRegionAt(plot.origin[0]+p.x,plot.origin[1]+p.y,plot.origin[2]+p.z).key))].sort();
    assert.equal(front.frontageRows,frontRows.length);assert.equal(front.fullBankReadback,true);assert.equal(front.sha256,a.frontSha256);
    assert(view.ready&&view.legal&&view.aimed&&view.fresh&&view.healthy&&view.expected.length>0&&Number.isSafeInteger(view.frame)&&view.frame>8);
    assert([view.ineligible,view.missing,view.pending,view.notDrawn].every(a=>Array.isArray(a)&&a.length===0));assert.deepEqual([...new Set([...view.expected,...view.offscreen])].sort(),keys);
    result.push(a.facadeReportSha256,a.frontSha256);
  }else{
    const front=r.frontage;assert.equal(front.sha256,a.frontSha256);const keys=[...new Set(storefrontRows(source,bp).map(v=>physicalRegionAt(plot.origin[0]+v.x,plot.origin[1]+v.y,plot.origin[2]+v.z).key))].sort();assert.deepEqual(front.required,keys);assert(front.witness.ready&&front.witness.n>=4&&!front.witness.missing.length&&!front.witness.pending.length&&!front.witness.faults.length);
  }
  await read(a.frontSha256);await read(a.counterSha256);await read(a.coldCounterSha256);
  const audit=await open(a.coldAuditSha256);
  if(r.continuation){
    const c=r.continuation,prior=await open(c.priorReportSha256),priorBytes=await read(c.priorLedgerSha256),priorDoc=JSON.parse(priorBytes);
    assert.deepEqual([prior.scope,prior.plot,prior.manifestSha256,prior.pairSha256,prior.verified,prior.held],[scope,plot,r.manifestSha256,r.pairSha256,false,r.held]);
    assert.deepEqual(prior.trades,r.trades);assert.deepEqual(priorDoc.receipts,receipts.slice(0,-1));assert.equal(JSON.parse(priorDoc.state).merchantAccount.stock,7);
    assert(c.retainedProfile&&c.noDuplicatePaidTrades&&c.recovered.ledgerSha256===c.priorLedgerSha256&&c.recovered.workday.movement.completedCycles===refill.priorCycle);
    assert(c.warmStartedMs>prior.custody.launches[0].closedMs&&c.coldStartedMs>c.warmClosedMs&&c.coldClosedMs>c.coldStartedMs);
    assert.deepEqual([audit.sessions,audit.historySha256],[c.finalSessions,c.finalHistorySha256]);assert(audit.sessions.length===2&&audit.sessions[0].sha256!==audit.sessions[1].sha256);
    assert(audit.history.length>=4&&audit.history.every(x=>[prior.custody.origin+'/preboot',prior.custody.origin+'/?alpha-preview'].includes(x.url)));
  }else checkKnownColdCustody(r.custody,audit);
  result.push(reportPin,a.ledgerSha256,a.workdaysSha256,a.coldAuditSha256);
 }
 assert.equal(new Set(result).size,result.length);return result;
}

