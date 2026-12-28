import assert from'node:assert/strict';import{createHash}from'node:crypto';import{nativeOwnerGeometry}from'./prestige-owner-claims.mjs';import{theaterInputs}from'./paired-theater-frontage.mjs';import{openVillagePlacementStage,consecutiveVillageRoadStages}from'../../src/civilization/placement-stage.mjs';import{draftVillagePlacementStorage,readVillagePlacementSave}from'../../src/civilization/placement-save-repair.mjs';import{openM2World,planM2WorldChoice}from'../../src/manual-biomes/m2-runtime-bridge.mjs';import{inspectSavedVillageStage}from'./village-plot-replay.mjs';
const digest=o=>createHash('sha256').update(JSON.stringify(o)).digest('hex'),point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isSafeInteger),key=p=>p[0]+','+p[2],editKey=p=>p.slice(0,3).join(',');
/** Final owner scope is derived from the actual sealed ordinary pair, not
 * nominated parcel coordinates. The planner has already proved both stock
 * road and both original door courses; include exact retained approaches and
 * changed terrain columns outside the footprint too. Never grant authority. */
export async function reviewOrdinaryTheaterOwner({result,handle,source,site,before,owners,requestSha256,descriptorSha256,exactDescriptorReservation}){
 assert(owners&&typeof owners.review==='function','Current real owner index required');
 assert(result?.ok&&result.state==='detached-ordinary-theater'&&result.ordinary,'Missing successful detached ordinary theater pair');const data=theaterInputs(handle,source,site),pair=result.ordinary;
 assert(pair.scope.site===site.id&&consecutiveVillageRoadStages(pair.placement,pair.paving,pair.scope),'Ordinary owner pair/road not consecutive');
 const placed=openVillagePlacementStage(pair.placement,pair.scope).stage,paved=openVillagePlacementStage(pair.paving,pair.scope).stage;
 assert.deepEqual(placed.before,before,'Changed actual prior six-bank source');
 const plot=placed.plots[0];assert.deepEqual([placed.plots,paved.plots],[[plot],[plot]]);assert.deepEqual([plot.canonicalId,plot.sourceVersion,plot.origin,plot.turns],[source.canonicalId,source.sourceVersion,result.pose.origin,result.pose.turns]);
 const selected=Array.isArray(data.placements)?data.placements.find(c=>c.orientations.length===1&&c.orientations[0]===plot.turns):data.placement;
 const contractPin=Array.isArray(data.placements)?source.turnContracts.find(c=>c.turns===plot.turns)?.placementContractSha256:source.placementContractSha256;
 assert(selected&&digest(selected)===contractPin,'Changed authenticated ordinary source contract');
 if(Array.isArray(data.placements))assert.deepEqual([result.selectedContract?.turns,result.selectedContract?.placementContractSha256],[plot.turns,contractPin]);
 assert(Array.isArray(result.route)&&result.route.length&&result.route.every(point),'Missing actual retained road course');
 assert(Array.isArray(result.approaches)&&result.approaches.length===selected.entrances.length&&result.approaches.every(c=>Array.isArray(c)&&c.length&&c.every(point)),'Missing exact original entrance approaches');
 assert(result.entrances?.length===selected.entrances.length&&result.entrances.every(e=>e.forward===true&&e.reverse===true),'Both real original entrance routes required');
 const geometry=nativeOwnerGeometry(pair,selected,result.route),seen=new Set(geometry.road.map(key)),add=v=>{if(!seen.has(key(v))){seen.add(key(v));geometry.road.push(v);}};
 for(const course of result.approaches)for(const at of course)add(at);
 const bank=draftVillagePlacementStorage(pair.scope.seed,before),opened=openM2World(bank,planM2WorldChoice(String(pair.scope.seed)));assert.equal(opened.source,'primary');assert.deepEqual(readVillagePlacementSave(bank,pair.scope.seed,{includePack3:true}),before);const prior=opened.world.base.save().edits;
 const after=await inspectSavedVillageStage(pair.paving,w=>w.base.save().edits,{allowCompactPack1:true});
 assert(Array.isArray(prior)&&Array.isArray(after));const old=new Map(prior.map(p=>[editKey(p),p])),next=new Map(after.map(p=>[editKey(p),p]));
 const [x,,z]=geometry.origin,[w,,d]=geometry.dimensions,[width,depth]=plot.turns%2?[d,w]:[w,d],external=p=>p[0]<x||p[0]>=x+width||p[2]<z||p[2]>=z+depth;
 for(const [k,p]of next)if(external(p)&&JSON.stringify(old.get(k))!==JSON.stringify(p))add(p.slice(0,3));
 for(const [k,p]of old)if(external(p)&&!next.has(k))add(p.slice(0,3));
 return reviewOrdinaryTheaterGeometry({geometry,source,site,owners,requestSha256,descriptorSha256,exactDescriptorReservation});
}
export function reviewOrdinaryTheaterGeometry({geometry,source,site,owners,requestSha256,descriptorSha256,exactDescriptorReservation}){
 assert(owners&&typeof owners.review==='function','Current real owner index required');
 assert.deepEqual([geometry.owner,geometry.version,geometry.site],[source.canonicalId,source.sourceVersion,site.id]);
 const review=owners.review(geometry);assert(review&&review.grantsPlacementAuthority===false,'Owner preflight must never grant placement authority');
 const self=review.hints.length===1&&review.hints[0]===source.canonicalId&&typeof exactDescriptorReservation==='function'?exactDescriptorReservation({source,site,seed:geometry.seed,requestSha256,descriptorSha256,dimensions:geometry.dimensions}):null;
 const accepted=review.state==='pending-root-reservation'&&!review.conflicts.length&&!review.unresolved.length&&(!review.hints.length||Boolean(self));
 return{accepted,geometry,review,descriptorSelf:self||null};
}