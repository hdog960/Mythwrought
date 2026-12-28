import assert from'node:assert/strict';import{readFile}from'node:fs/promises';import{createHash}from'node:crypto';import{generalStoreSources,prepareReviewedGeneralStore}from'../../src/civilization/original-general-store.mjs';import{openVillagePlacementStage,villagePlacementStageScope,consecutiveVillageRoadStages}from'../../src/civilization/placement-stage.mjs';import{runtimeSectionForY}from'../../src/world-height.mjs';import{routeOwners}from'./workday-observer.mjs';
const sha=x=>createHash('sha256').update(typeof x==='string'||Buffer.isBuffer(x)?x:JSON.stringify(x)).digest('hex'),point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite),dist=(a,b)=>a.reduce((n,x,i)=>n+Math.abs(x-b[i]),0),chunk=x=>Math.floor(x/16);
/** Negative-only advisory from a known fitted, signed prior native worker route.
 * It never supplies terrain, ownership, workday, visibility, or placement authority. */
export async function prepareTranslatedShopGroundWindow({blueprint,sourceVersion,priorNative,pair,priorInstalled,priorNativeSha256,pairSha256}){
 const scope=villagePlacementStageScope(pair.placement);assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));const P=openVillagePlacementStage(pair.placement,scope).stage,[plot]=P.plots;assert(P.plots.length===1&&plot.turns===0&&plot.sourceVersion===sourceVersion&&blueprint.id===plot.canonicalId);
 const registered=generalStoreSources.find(x=>x.canonicalId===blueprint.id&&x.sourceVersion===sourceVersion);assert(registered&&sha(blueprint)===(registered.payloadSha256??registered.sourceVersion),'Exact registered authored payload required');const prepared=await prepareReviewedGeneralStore(blueprint,sourceVersion);assert(prepared,'Registered source category/biome/size/geometry mismatch');const {role}=prepared;assert(role.publicShift===0&&role.stockPolicyRevision);
 const row=priorNative.results.find(r=>r.canonicalId===plot.canonicalId&&r.sourceVersion===sourceVersion&&r.state==='native-placement'),a=row?.accepted;
 assert(priorNative.saveUnchanged&&priorNative.site.id===scope.site&&priorNative.seed===scope.seed&&priorNative.generator===scope.generator&&a);
 assert.deepEqual([a.origin,a.turns,a.stageSha256,a.pavedStageSha256],[plot.origin,plot.turns,sha(pair.placement),sha(pair.paving)]);
 const relative=p=>p.map((v,i)=>v-plot.origin[i]),n=a.interiors.nativeWorkday;let shift=a.shiftPlan;
 if(!shift&&priorInstalled){
  assert(priorInstalled.installed===true&&priorInstalled.verified===true&&priorInstalled.jobReady===true&&priorInstalled.admitted===false&&priorInstalled.saved==='World edits verified and saved'&&priorInstalled.originClosed==='ECONNREFUSED'&&priorInstalled.cold?.fromServiceWorker===true);
  assert.deepEqual(priorInstalled.scope,scope);assert.deepEqual(priorInstalled.plot,plot);
  assert(/^[a-f0-9]{64}$/.test(priorNativeSha256??'')&&/^[a-f0-9]{64}$/.test(pairSha256??''));assert.equal(priorInstalled.reportPin,priorNativeSha256);assert.equal(priorInstalled.pairSha256,pairSha256);
  shift=priorInstalled.shiftPlan;
 }
 assert(shift,'Exact prior native or genuine installed shift plan required');assert.deepEqual(shift.route??shift.course,n.route);assert.deepEqual(shift.counter,n.publicCell);assert.equal(n.route.length,role.route.length);
 const route=n.route.map(relative),counter=relative(shift.counter),aside=shift.aside.map(relative);assert.deepEqual(counter,role.publicCell);assert(aside.length===2&&aside.every(point)&&dist(counter,aside[0])===1&&dist(aside[0],aside[1])===1&&aside.every(p=>p[1]===counter[1]));
 for(const [i,p]of route.entries()){const local=role.route[i].map((v,j)=>v+(j===1?0:.5));assert(point(p)&&p.every((v,j)=>Math.abs(v-local[j])<=.15),'Retained fitted route exceeds exact authored local cell bound');}
 return function forecast(origin){
  assert(point(origin)&&origin.every(Number.isSafeInteger));const at=p=>p.map((v,i)=>v+origin[i]),course=route.map(at),owners=routeOwners(course,role.appearance),path=[counter,...aside].map(p=>at(p).map((v,i)=>v+(i===1?0:.5))),bad=[];
  if(owners.some(o=>runtimeSectionForY(o.cell[1])!==0)||path.some(p=>runtimeSectionForY(p[1])!==0))return{eligibleForecast:false,reason:'outside-ground-window-advisory-scope',authority:false};
  for(let i=0;i<path.length-1;i++)for(let k=0;k<=8;k++){const q=path[i].map((v,j)=>v+(path[i+1][j]-v)*k/8);for(const o of owners)if(Math.abs(chunk(o.cell[0])-chunk(q[0]))>1||Math.abs(chunk(o.cell[2])-chunk(q[2]))>1)bad.push(o.key);}
  return{eligibleForecast:bad.length===0,origin,owners:owners.map(x=>x.key),unprotected:[...new Set(bad)],counter:at(counter),aside:aside.map(at),advisoryOnly:true,authority:false};
 };
}

/** Filter the already-ranked stock shortlist in original order. Does not
 * claim a projected pose is actually grounded/mounted or grant authority. */
export async function filterRetainedShopRankedCandidates({ranked,blueprint,sourceVersion,priorNative,pair,priorInstalled,priorNativeSha256,pairSha256}){
 const forecast=await prepareTranslatedShopGroundWindow({blueprint,sourceVersion,priorNative,pair,priorInstalled,priorNativeSha256,pairSha256}),{role}=await prepareReviewedGeneralStore(blueprint,sourceVersion);
 assert(ranked?.grantsPlacementAuthority===false&&Array.isArray(ranked.results)&&ranked.results.length===1);
 const row=ranked.results[0];assert.deepEqual([row.canonicalId,row.sourceVersion,row.placementSha256],[blueprint.id,sourceVersion,role.placementSha256]);assert(Array.isArray(row.poses)&&Number.isSafeInteger(ranked.seed)&&typeof ranked.site==='string');
 const reviewed=row.poses.map(p=>{assert(p.turns===0&&point(p.origin)&&p.origin.every(Number.isSafeInteger));return{pose:p,forecast:forecast(p.origin)};});
 return{schema:'mythwrought.retained-shop-ranked-residency-advisory.v1',source:row.canonicalId,version:row.sourceVersion,contractSha256:row.placementSha256,seed:ranked.seed,site:ranked.site,ownerObservation:row.ownerObservation,reviewed:reviewed.length,eligible:reviewed.filter(x=>x.forecast.eligibleForecast),excluded:reviewed.filter(x=>!x.forecast.eligibleForecast),advisoryOnly:true,grantsPlacementAuthority:false};
}


/** Explicit opt-in pinned prior native evidence, consumed only as a refusal filter. */
export async function openPinnedRetainedShopPoseFilter({option,blueprint,sourceVersion,contract,destinationSeed,read=readFile}){
 const mark=option.lastIndexOf('#'),path=option.slice(0,mark),digest=option.slice(mark+1);
 assert(mark>0&&/^[a-f0-9]{64}$/.test(digest),'Expected pinned retained shop spec');
 const raw=await read(path);assert.equal(sha(raw),digest,'Changed retained shop spec');
 const spec=JSON.parse(raw);assert.deepEqual([spec.id,spec.version,spec.contractSha256],[blueprint.id,sourceVersion,sha(contract)]);
 const pinned=async x=>{assert(x&&typeof x.path==='string'&&/^[a-f0-9]{64}$/.test(x.sha256));const bytes=await read(x.path);assert.equal(sha(bytes),x.sha256,'Changed retained shop input');return JSON.parse(bytes);};
 const priorNative=await pinned(spec.native),pair=await pinned(spec.pair),priorInstalled=spec.installed?await pinned(spec.installed):undefined;
 assert.notEqual(priorNative.seed,destinationSeed,'Independent retained shop seed required');
 const forecast=await prepareTranslatedShopGroundWindow({blueprint,sourceVersion,priorNative,pair,priorInstalled,priorNativeSha256:spec.native.sha256,pairSha256:spec.pair.sha256});
 return pose=>{if(pose.turns!==0)return{reason:'retained-shop-unforecastable-turn',authority:false};const result=forecast(pose.origin);return result.eligibleForecast?null:{...result,reason:'retained-shop-route-residency',authority:false};};
}
