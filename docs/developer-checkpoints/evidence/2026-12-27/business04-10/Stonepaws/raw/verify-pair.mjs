import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
// Native placement only. Reopen the exact paved stage without a browser.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const {petShopSources}=await import(pathToFileURL(resolve('src/civilization/original-pet-shops.mjs')).href);
const {prepareReviewedGeneralStore}=await import(pathToFileURL(resolve('src/civilization/original-general-store.mjs')).href);
const {tradePlacementTransform,orientedTradeShape}=await import(pathToFileURL(resolve('src/civilization/trade-materializer.mjs')).href);
const {openPinnedBuilderSources}=await import(pathToFileURL(resolve('tools/civilization/pinned-builder-sources.mjs')).href);
const {openStagedShopWorld}=await import(pathToFileURL(resolve('tools/civilization/open-staged-shop-world.mjs')).href);
const {planShiftAside}=await import(pathToFileURL(resolve('tools/civilization/workday-observer.mjs')).href);
const {collides}=await import(pathToFileURL(resolve('src/voxel.mjs')).href);
const {waterImmersion}=await import(pathToFileURL(resolve('src/physics.mjs')).href);
const {fitAuthoredWorkerDoorways}=await import(pathToFileURL(resolve('src/civilization/worker-doorway-course.mjs')).href);
const {traverseRetainedDescent}=await import(pathToFileURL(resolve('src/living-underworld/retained-switchback-descent-route.mjs')).href);
const {consecutiveVillageRoadStages,openVillagePlacementStage,villagePlacementStageScope}=await import(pathToFileURL(resolve('src/civilization/placement-stage.mjs')).href);
const read=name=>readFile(new URL(name,import.meta.url)),sha=b=>createHash('sha256').update(b).digest('hex');
const source=petShopSources.find(shop=>shop.key==='stonepaws'),{canonicalId,sourceVersion,placementSha256}=source;
const blueprint=JSON.parse(await read('original-source.json'));
if(process.env.BUILDER) {
 const builder=await openPinnedBuilderSources(resolve(process.env.BUILDER));
 const frozen=await builder.inherited.inspectPlacementSource(canonicalId,sourceVersion);
 assert.deepEqual(frozen.blueprint,blueprint);
}
assert.equal(sha(JSON.stringify(blueprint)),sourceVersion);
const {role,choices,skip,moves,supports}=await prepareReviewedGeneralStore(blueprint,sourceVersion);
assert.deepEqual([skip,moves,supports],[[],[],[]]);
const bytes=await read('native-report.json'),report=JSON.parse(bytes),pair=await read('native-pair.json');
const {placement,paving}=JSON.parse(pair), scope=villagePlacementStageScope(placement);
assert(consecutiveVillageRoadStages(placement,paving,scope));
const {stage}=openVillagePlacementStage(paving,scope),[plan]=stage.plots, {origin,turns}=plan;
const [result]=report.results, {accepted}=result;
assert.equal(result.state,'native-placement');
assert.deepEqual([plan.canonicalId,plan.sourceVersion,scope.site,scope.seed,scope.generator,stage.plots.length,turns],[canonicalId,sourceVersion,report.site.id,report.seed,report.generator,1,0]);
assert.deepEqual([report.site.classification,report.site.biome,report.saveUnchanged,report.productionQualified,accepted.origin,accepted.turns,accepted.stageSha256,accepted.pavedStageSha256,accepted.publicApproachCourse.contractSha256],['village',source.biome,true,false,origin,turns,sha(placement),sha(paving),placementSha256]);
const world=await openStagedShopWorld(stage.staged,scope),at=tradePlacementTransform(blueprint,plan);
const shift=planShiftAside(world,blueprint,plan,accepted.mountedEntrances[0].at);
assert.deepEqual(JSON.parse(JSON.stringify(shift)),accepted.shiftPlan);
assert.deepEqual(accepted.interiors.nativeWorkday.fixtures,role.fixtures);
for(const {at:p} of stage.road) assert.equal(world.get(...p),71);
const counts={};
for(const v of blueprint.voxels){
  const loc=[v.x,v.y,v.z], p=at(loc), choice=choices.find(c=>c.at.join()===loc.join());
  const shape=orientedTradeShape(v.material,choice?.orientation??v.orientation??0,turns,choice?.variant??v.physicalVariant);
  const row=shape.sourcePack===3?world.pack3Runtime.get(p):shape.sourcePack===5?world.pack5Layer.cell(p):world.manual14Layer.get(p);
  const actual=shape.sourcePack===2?world.get(...p):row?.numericId??row?.blockId??row?.id;
  if(shape.sourcePack===5)assert.deepEqual([row.symbolicId,row.anchor,row.rotation,row.variant],[v.material,p,choice.orientation,choice.variant]);
  else assert.equal(actual,shape.numericId,JSON.stringify({v,row,actual,expected:shape.numericId}).slice(0,490));
  counts[v.material]=(counts[v.material]??0)+1;
}
const safe=([x,feet,z])=>!collides(world,x,feet,z)&&collides(world,x,feet-.002,z)&&waterImmersion(world,{x,feet,z})===0;
const center=([x,y,z])=>[x+.5,y,z+.5];
const load=p=>import(pathToFileURL(resolve(p)).href);
const {createM7MobCollisionReader}=await load('src/mobs/ecosystem-world-geometry.mjs');
const {createWorldQuery}=await load('src/mobs/world-query.mjs');
const {runtimeSectionForY}=await load('src/world-height.mjs');
const {ELDERWOOD_WORKERS}=await load('src/world-ascension/aetherwilds-workplace-actors.mjs');
const actor=ELDERWOOD_WORKERS.find(({id})=>id===(role.appearance??'aw:seed-trader')).species;
const query=createWorldQuery(createM7MobCollisionReader(world),{
 resident:()=>true,sectionAt:runtimeSectionForY,observe:([x,feet,z])=>({hazard:waterImmersion(world,{x,feet,z})>0})
});
function fit(route){
 const doorways=role.paired.doors.filter(d=>route.some(p=>p.join()===d.at.join())).map(d=>({...d,plannedClosure:'pack2:020'}));
 return fitAuthoredWorkerDoorways(world,{local:route.map(center),doorways,turns,at,playerAt:p=>at(p,0),certifiedEndpoints:route!==role.route,check:p=>safe(p)&&(route!==role.route||query.grounded(p,actor.body))});
}
function measure(route){
 const points=fit(route);assert(points);
 for(const [x,y,z] of route)assert.equal(world.get(...at([x,y-1,z])),59);
 const course=points.map(([x,feet,z])=>({x:x-.5,feet,z:z-.5}));
 const forward=traverseRetainedDescent(world,course),reverse=traverseRetainedDescent(world,course.toReversed());
 assert(forward.ok&&reverse.ok,JSON.stringify({route,forward,reverse}));
 return {route,points,samples:16*(route.length-1)+1,forward,reverse};
}
const publicCourses=role.paired.publicCourses.map(({entry,route})=>{
 assert.deepEqual(route.at(-1),role.publicCell);
 assert(route.every(cell=>role.route.every(c=>c.join()!==cell.join())));
 const m=measure(route);
 return {entry,steps:route.length,interpolationSamples:m.samples,forward:m.forward,reverse:m.reverse};
});
assert.equal(publicCourses.length,2);
const clerk=measure(role.route);
assert.deepEqual(clerk.points,shift.course);
const pins={};
for(const f of ['verify-pair.mjs','../Pool04-10.patch','../base596.patch','../validation/reconciliation.json','input.json','bank.json','../validation/tests.log'])pins[f]=sha(await read(f));
console.log(JSON.stringify({scope:'Native pair and stock physics only',installed:false,admitted:false,readinessCredit:0,head:JSON.parse(await read('../validation/reconciliation.json')).head,site:scope.site,seed:scope.seed,origin,turns,workerId:scope.site+':'+shift.job,publicCell:shift.counter,roadCells:stage.road.length,canonicalId,sourceVersion,placementSha256,voxels:blueprint.voxels.length,counts,fixtures:role.fixtures.length,skip,moves,supports,publicCourses,clerk:{steps:clerk.route.length,interpolationSamples:clerk.samples,forward:clerk.forward,reverse:clerk.reverse},reportSha256:sha(bytes),pairSha256:sha(pair),placementStageSha256:sha(placement),pavedStageSha256:sha(paving),pins},null,2));
