// Verify a sealed inventory inspection observation and replay its installed native pair with the patched stock readers.
// Command: node inv1163-verify.mjs EVIDENCE_SITE PRIVATE_MANIFEST PATCHED_GAME_ROOT
import assert, { deepEqual as eq } from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync as read } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [folder,manifest,game]=process.argv.slice(2);
assert(folder&&manifest&&game);
const load=path=>import(pathToFileURL(resolve(game,path+'.mjs')));
const sha=x=>createHash('sha256').update(typeof x==='string'||Buffer.isBuffer(x)?x:JSON.stringify(x)).digest('hex');
const hashes={};
function get(name,pin,path=join(folder,name)) {
  const buf=read(path);
  const actual=hashes[name]=sha(buf);
  if(pin!==undefined) eq(actual,pin,name);
  return buf;
}
const json=(...args)=>JSON.parse(get(...args));
const r=json('report.json'),{scope,plot,role,source,sourceVersion,placementSha256,pavingSha256,warmOwners,cold}=r;
eq([r.verified,r.installed,r.installedFunctional,r.jobReady,r.candidateOnly,r.admitted,r.poolCredit,r.pendingIndependentReview,r.errors,r.failure,r.saved],
   [true,true,true,false,true,false,false,true,[],undefined,'World edits verified and saved']);
const aisle=r.observerCourse;
if(source==='r1:greenhouse:desert:small:004'){
 eq(r.runnerSha256,'e53eed343b71701df77b89514828dba94a44f4c33da19142c3ac7477c0de044b');
 eq(sha(read(new URL('sun1175-observe.mjs',import.meta.url))),r.runnerSha256);
 eq([sourceVersion,r.development,r.rootReservationSha256,plot.origin,r.pairSha256,r.overrides],[
  'bab1adf0685a91fc6bcbd509b0ad80bc95bf28ea1732d07893c5371f0802f632','0d877b0578aabd1c469ed6a2ca013a1f2f1ad944',
  '31acc859a44300b91e111086ace1a46780d038d9285d02a7e5a9ab292bab1507',[192355,10,-149455],
  'f3a9a358769ef043b8191f1dbfdc9eba6aeaf91435753f24ecda3dedcf12646f',[]]);
 eq(r.manifestSha256,'56e8c37c8d9d176a813e94cd403436db610c0f9da12ceb7a670389ad954e09e8');
 const reservation=json('reservation.json','f3d12f3681d6c32a46032f55f1dc29819296db371656a4eca9c7b242182452f7');
 eq([reservation.distinctOwnerColumns,reservation.rootReservation.reservationSha256,reservation.actualPavers.length,
     reservation.endpoints.length,reservation.publicApproach.extraDistinctColumns.length,reservation.publicApproach.additionalPavers],
    [12,r.rootReservationSha256,3,2,7,0]);
 const {gunzipSync}=await import('node:zlib');
 const geom=gunzipSync(get('intrinsic.json.geometry/'+sourceVersion+'.json.gz'));
 eq(sha(geom),sourceVersion);
 const bp=JSON.parse(geom);
 eq([bp.id,bp.placements.length],[source,17047]);
 const walkable=new Set(bp.walkable.map(String));
 const {visualFrameHandoff}=await load('tests/helpers/civ-prestige-visual-handoff');
 const local=p=>p.map((x,i)=>x-plot.origin[i]);
 assert(!aisle);
 eq(r.aisleExit.point,r.nativeWorkers[0].publicCell);
 eq(r.aisleExit.worker.id,r.inspectionWorkday.id);
 assert(r.aisleStance.onGround&&!r.aisleStance.creative&&r.aisleExit.worker.actor.grounded&&r.aisleExit.worker.completedCycles>=1);
 assert(walkable.has(String(local([Math.floor(r.aisleStance.x),Math.round(r.aisleStance.feet),Math.floor(r.aisleStance.z)]))));
 const checkView=v=>{
   assert(v.tracked);
   const bytes=read(join(folder,v.file));
   eq([sha(bytes),v.sha256,bytes.readUInt32BE(16),bytes.readUInt32BE(20)],[r.screenshots[v.file],r.screenshots[v.file],940,528]);
   eq(v.localCell,local(v.cell));assert(walkable.has(String(v.localCell)));
   eq(v.originStopped,v.file.startsWith('cold-clerk-'));
   eq(v.before.worker.actor.id,v.after.worker.actor.id);
   assert(v.before.atMs<=v.snapTime&&v.after.atMs>=v.snapTime&&v.after.frame.frame>v.before.frame.frame);
   eq(v.contextRows,[{at:[v.cell[0],10,v.cell[2]]},{at:[Math.floor(v.target[0]),10,Math.floor(v.target[2])]}]);
   for(const s of [v.before,v.after]){
    const {pose,worker,mob,frame}=s;
    eq([s.ground,s.active,s.bodyClear,s.resident,s.offline,pose.onGround,pose.creative],[4,false,true,true,true,true,false]);
    assert(Math.hypot(pose.x-v.cell[0]-.5,pose.z-v.cell[2]-.5,pose.feet-v.cell[1])<.08);
    eq([worker.id,worker.restored,worker.actor.grounded,mob.tracked.species,mob.tracked.id,mob.tracked.grounded,mob.tracked.position],
       [r.inspectionWorkday.id,v.originStopped,true,worker.id,worker.actor.id,true,worker.actor.position]);
    assert(mob.visible&&mob.drawn>0&&mob.drawCalls>0&&mob.gpuBytes>0&&!mob.contextLost&&mob.glError===0);
    eq(mob.renderedFrames,frame.frame);
    if(v.originStopped)eq(s.duty.handoff,r.handoff);
    else eq(s.duty.handoff,null);
    const handoff=visualFrameHandoff(v.contextRows,frame,{target:v.target,priorFrame:v.priorFrame});
    if(s===v.before)eq(handoff,v.handoff);
    assert(handoff.ready);
   }
 };
 for(const [name,hash] of Object.entries(r.screenshots))get(name,hash);
 for(const stopped of [false,true]){
  const views=r.clerkViews.filter(v=>v.originStopped===stopped&&v.tracked);
  assert(views.length);
  for(const v of views)checkView(v);
  for(const u of [v=>v.before.mob.tracked.species='other',v=>v.before.pose.onGround=false,v=>v.after.frame.drawn=[],v=>v.before.worker.restored=!v.before.worker.restored]){
    const bad=structuredClone(views[0]);u(bad);assert.throws(()=>checkView(bad));
  }
 }
 eq([r.rendererSha256,sha(read(resolve(game,'src/terrain-mesh-composition.mjs'))),r.coldCache.entries['./src/terrain-mesh-composition.mjs']],
    Array(3).fill('5554e76ca735e0a74a0f8567710bcd95ad19731525cb14049e9e447927f018e2'));
 eq([r.finalStoppedCheck,r.coldCache.offline,r.coldCache.controller],['ECONNREFUSED',true,r.custody.origin+'/sw-m5.js']);
 const privateAssets=JSON.parse(read(manifest)).assets;
 for(const [name,h] of Object.entries(r.coldCache.entries))eq(h,privateAssets[name]);
 assert(Object.keys(r.coldCache.entries).some(k=>k.includes(sourceVersion)));
} else if (aisle) {
  assert(['snow-sleetgrove','mountain-slatefern'].includes(role.key));
  eq(r.runnerSha256,'a9536ef79f16edcfe82e7f2d67450d414041e76cbbc897e95e2b6911074f1828');
  assert(aisle.pose.onGround && !aisle.pose.creative);
  const event=aisle.join;
  eq(event.point,role.publicCell.map((x,i)=>x+plot.origin[i]));
  assert(event.worker.actor.grounded && event.worker.completedCycles>=1);
  eq(event.worker.id,r.inspectionWorkday.id);
  eq(aisle.aislePath[0],role.publicCell);
  eq(aisle.aislePath.at(-1),aisle.aisleLocal);
  for (const view of aisle.positions) {
    eq(view.worker.id,event.worker.id);
    assert(view.worker.actor.grounded && view.time < event.time);
    assert([aisle.aisle,aisle.closer].some(q=>q.join()===view.target.join()));
  }
} else eq(r.runnerSha256,'4c6be7a639bd37c2e7ab7eaa9b170259fdbed34ab10a444f771e8d1fa31c6d4a');
const {assets}=json('private-manifest.json',r.manifestSha256,manifest);
const native=json('native-report.json',r.nativeReportSha256),summary=json('summary.json',r.nativeSummarySha256);
const pair=json('pair.json',r.pairSha256),contract=r.sourceContractSha256;
for(const pin of [r.manifestSha256,r.nativeReportSha256,r.nativeSummarySha256,r.pairSha256,sourceVersion,contract,assets['./'],
  r.ledgerBeforeSha256,r.ledgerSha256,r.workdaySha256,cold.ledgerSha256,cold.workdaySha256,r.visitAuditSha256])
  assert.match(pin,/^[a-f0-9]{64}$/);
for(const module of ['main','civilization/ordinary-desert-village','civilization/desert-village-workplaces',
  'civilization/original-inventory-inspection','civilization/workplace-citizen']) {
  const path='./src/'+module+'.mjs';
  eq(sha(read(resolve(game,path))),assets[path],path+' differs from the installed runtime');
}
const {originalInventoryInspections,inventoryInspectionFor}=await load('src/civilization/original-inventory-inspection');
const {settlementClassAtRegion,settlementRegionContains,settlementBiomeAt}=await load('src/civilization/site-discovery');
const {settlementLandmarkId,describeProceduralSettlement}=await load('src/civilization/settlement-identity');
const {consecutiveVillageRoadStages,openVillagePlacementStage}=await load('src/civilization/placement-stage');
const {inspectSavedVillageStage}=await load('tools/civilization/village-plot-replay');
const {inspectVillageWorkplaces}=await load('src/civilization/desert-village-workplaces');
const {saveFingerprint}=await load('src/persistence');
const {routePosition}=await load('src/civilization/workplace-citizen');
const {checkColdCustody}=await load('tests/helpers/civ-prestige-cold-custody');
const {alphaBuildingScope}=await load('assets/civilization/alpha-1515-scope');
eq([native.builderHead,native.builderTree],[alphaBuildingScope.builderHead,alphaBuildingScope.builderTree]);
eq(originalInventoryInspections.length,8);
assert(alphaBuildingScope.originals.some(([id,v,stage])=>id===source&&v===sourceVersion&&stage==='alpha'));
eq(sha(read(resolve(game,'assets/civilization/alpha-1515-scope.mjs'))),summary.alphaSha256);
eq(json('role-source.json'),{source,version:sourceVersion,contract,role});
eq(summary.source,{canonicalId:source,sourceVersion,placementContractSha256:contract});
eq([source,sourceVersion,contract,role.settlement,role.occupation,role.appearance,role.publicShift,role.publicService,role.stockPolicyRevision],
   [role.canonicalId,role.sourceVersion,role.placementContractSha256,'town','inventory-clerk','aw:seed-trader',0,'inventory-inspection',undefined]);
assert.match(source,/^r1:(farm-barn|greenhouse):[a-z-]+:(large|medium|small):\d+$/);
eq(role,inventoryInspectionFor(plot));
eq([native.site,native.seed,native.generator,native.productionQualified,native.saveUnchanged],[summary.site,scope.seed,scope.generator,false,true]);
eq([summary.site.id,summary.site.biome,summary.site.classification],[scope.site,r.biome,'town']);
eq([summary.ok,summary.admitted,summary.authority,summary.saveUnchanged,summary.scope,pair.scope],[true,false,'detached-only',true,scope,scope]);
eq([summary.nativeReportSha256,summary.pairSha256,summary.placementSha256,summary.pavingSha256],
  [r.nativeReportSha256,r.pairSha256,sha(pair.placement),sha(pair.paving)]);
eq([placementSha256,pavingSha256],[summary.placementSha256,summary.pavingSha256]);
eq(plot,{canonicalId:source,sourceVersion,origin:summary.pose.origin,turns:0});
const [seed,rx,rz]=scope.site.split(':').slice(2).map(Number);
eq(scope.site,'civ:surface-v1:'+ [seed,rx,rz].join(':'));
eq([seed,settlementClassAtRegion(seed,rx,rz)],[scope.seed,'town']);
assert(settlementRegionContains(rx,rz,plot.origin[0],plot.origin[2]));
eq(settlementBiomeAt(plot.origin[0],plot.origin[2],seed),r.biome);
eq(r.biome,source.split(':')[2]);
eq(r.name,describeProceduralSettlement({id:scope.site,classification:'town',biome:r.biome}).name);
const result=native.results.find(x=>x.canonicalId===source&&x.sourceVersion===sourceVersion);
const a=result.accepted;
eq([result.state,a.origin,a.turns,a.stageSha256,a.pavedStageSha256],['native-placement',plot.origin,0,placementSha256,pavingSha256]);
const approach=a.publicApproachCourse;
eq([approach.scope,approach.classification,approach.plot,approach.contractSha256,approach.placementSha256,approach.companionPavingSha256],
  [scope,'town',plot,contract,placementSha256,pavingSha256]);
for(const leg of [approach.winner.forward,approach.winner.reverse]) assert(leg.ok&&leg.frames>0&&leg.reached===approach.winner.course.length);
const world=p=>p.map((x,i)=>x+plot.origin[i]);
const route=role.routeOffset.map(world),publicCell=world(role.publicCell);
eq(a.interiors,{occupation:role.occupation,route,publicCell});
eq(r.nativeWorkers,[{contract:role,route,publicCell}]);
assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));
const p=openVillagePlacementStage(pair.placement,scope).stage,q=openVillagePlacementStage(pair.paving,scope).stage;
eq([p.plots,q.plots],[[plot],[plot]]);
eq(sha(p.before),summary.beforeSha256);
eq(p.staged,q.before);
eq(warmOwners.receipt,{placementSha256,pavedStageSha256:pavingSha256,plots:[plot]});
assert(q.road.length>0&&q.road.length===summary.roadCells&&q.road.every(v=>v.state.id===71));
eq(warmOwners.road,q.road.map(()=>71));
const base=JSON.parse(q.staged.base[0]);
base.edits.sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]||a[3]-b[3]);
eq(warmOwners.banks,Object.fromEntries(Object.entries(q.staged).map(([k,v])=>[k,sha(k==='base'?base:v)])));
eq(warmOwners.fixtures.length,role.fixtures.length);
assert(warmOwners.fixtures.every(x=>Number.isInteger(x.id)&&x.id===x.expected));
for(const f of role.fixtures) {
  const fixture=warmOwners.fixtures.find(x=>x.at.join()===world(f.at).join());
  eq(fixture.id,f.block??f.numericId);
  if(f.asset) eq(fixture.asset,f.asset);
  if(!fixture.live) eq([fixture.facing,fixture.orientation],[f.orientation,f.orientation]);
}
const byType=new Set();
for(const {fixture,waypoint,label} of role.inspectionStations) {
  const f=role.fixtures[fixture],at=world(f.at),pos=route[waypoint].map(Math.floor);
  byType.add(f.numericId);
  eq(warmOwners.fixtures.find(x=>x.at.join()===at.join()).purpose,label);
  eq(pos[1],at[1]);
  eq(Math.abs(pos[0]-at[0])+Math.abs(pos[2]-at[2]),1);
  assert(r.adjacentStations.find(x=>x.numericId===f.numericId).hits.some(h=>h.index===waypoint&&h.at.join()===at.join()));
  const seen=r.closestStations[waypoint];
  eq([seen.label,seen.fixture,seen.waypoint,seen.point],[label,fixture,waypoint,route[waypoint]]);
  eq(seen.distance,Math.hypot(...seen.position.map((x,i)=>x-seen.point[i])));
}
eq(byType,new Set([172]));
// Reopen the original construction image via the game's own reader. No settlement or player writes.
const replay=await inspectSavedVillageStage(pair.paving,w=>{
  const mounted=inspectVillageWorkplaces(w,[plot],[inventoryInspectionFor(plot)]);
  const foreign={...plot,sourceVersion:'0'.repeat(64)};
  eq(inspectVillageWorkplaces(w,[foreign],[role]),[]);
  for(const stop of role.inspectionStations){
    const changed=structuredClone(role);
    changed.fixtures[stop.fixture].numericId=0;
    eq(inspectVillageWorkplaces(w,[plot],[changed]),[]);
  }
  eq(inspectVillageWorkplaces(w,[plot],[{...role,floor:0}]),[]);
  return mounted;
},{allowCompactPack1:true});
eq(replay,r.nativeWorkers);
const worker=scope.site+':'+role.key+':inventory-clerk',duty=r.inspectionWorkday;
eq([duty.id,duty.intent,duty.restored,duty.actor.grounded,duty.placementRevision,duty.registrationRevision],
  [worker,role.intents.rest[0],false,true,1,1]);
assert(Number.isSafeInteger(duty.completedCycles)&&duty.completedCycles>=1);
assert(Math.hypot(...duty.actor.position.map((x,i)=>x-route.at(-1)[i]))<.19);
for(const pose of [r.inspectionStance,r.beforeHandoff.pose,r.afterHandoff.pose,r.coldStance]) {
  assert(pose.onGround&&!pose.creative&&Math.abs(pose.feet-publicCell[1])<.08);
  assert(Math.hypot(pose.x-publicCell[0]-.5,pose.z-publicCell[2]-.5)<.12);
}
const {travel,rest}=role.intents;
const observed=r.warmTrace;
assert(observed.length>2);
assert(observed.every((p,i)=>i===0||p.elapsedMs>observed[i-1].elapsedMs));
const changed=observed.filter((t,i,all)=>!i||t.intent!==all[i-1].intent||t.completedCycles!==all[i-1].completedCycles);
const phases=changed.map(t=>[t.intent,t.completedCycles]);
const cursor=phases.findIndex(([name,cycle])=>name===rest[1]&&cycle===duty.completedCycles-1);
assert(cursor>=1&&observed.some(t=>t.grounded&&t.intent===travel[0]));
eq(phases.slice(cursor-1,cursor+3),[[travel[1],duty.completedCycles-1],[rest[1],duty.completedCycles-1],[travel[0],duty.completedCycles],[rest[0],duty.completedCycles]]);
const offer=r.beforeHandoff.duty.offer;
eq([offer.id,offer.label,offer.canonicalId,offer.sourceVersion,offer.service,offer.point,offer.cycle],
  [settlementLandmarkId(scope.site,role.key),role.building,source,sourceVersion,'inventory-inspection',publicCell,duty.completedCycles]);
const record={kind:role.recordKind,inspected:role.fixtures[role.inspectionStations[0].fixture].at,recorded:role.fixtures[role.inspectionStations[1].fixture].at,cycle:duty.completedCycles};
eq([offer.record,r.beforeHandoff.duty.record,r.afterHandoff.duty.record],[record,record,record]);
eq(cold.snapshot.duty.record,{...record,cycle:cold.snapshot.worker.completedCycles});
eq(r.confirmationMessage,'You acknowledge the '+role.recordKind+' record with the clerk at '+role.building+'.');
const expected={canonicalId:source,sourceVersion,point:publicCell,cycle:duty.completedCycles};
eq([r.beforeHandoff.confirmationVisible,r.beforeHandoff.duty.handoff,r.afterHandoff.confirmationVisible,r.afterHandoff.duty.offer],[true,null,false,null]);
for(const snap of [r.beforeHandoff,r.afterHandoff,cold.snapshot]) {
  eq([snap.worker.id,snap.acceptance.tradeAvailable,snap.acceptance.citizens],[worker,false,[worker]]);
}
eq([r.handoff,r.afterHandoff.duty.handoff,cold.handoff,cold.snapshot.duty.handoff],[expected,expected,expected,expected]);
eq(cold.snapshot.acceptance.phase,'reopened');
const work=get('workday.json',r.workdaySha256),{payload,checksum}=JSON.parse(work),day=JSON.parse(payload);
eq(saveFingerprint(payload),checksum);
eq(day.inspection,{...record,cycle:day.movement.completedCycles});
eq([day.version,day.id,day.placement,day.handoff,day.movement],[1,worker,placementSha256,expected,r.savedMovement]);
assert(day.movement.completedCycles>=duty.completedCycles);
assert(routePosition(day.movement,route[0],[route.slice(1),route.slice(0,-1).reverse()]));
const ledger=get('ledger.json',r.ledgerSha256),l=JSON.parse(ledger);
eq(r.ledgerBeforeSha256,r.ledgerSha256);
eq(JSON.parse(l.scope),['world:'+scope.seed+':'+scope.site,scope.generator,'combined-civ-placement-v1']);
eq(l.receipts.map(x=>x.request.source),['civ:placement','civ:road']);
eq(JSON.parse(l.receipts[0].request.evidence),{...scope,digest:placementSha256});
eq(JSON.parse(l.receipts[1].request.evidence),{...scope,digest:pavingSha256,kind:'road'});
assert(ledger.equals(get('cold-ledger.json',cold.ledgerSha256))&&work.equals(get('cold-workday.json',cold.workdaySha256)));
eq([cold.originState,cold.offline,cold.exactOwners,cold.owners,cold.sameWorker,cold.exactLedger,cold.exactInitialWorkday],['ECONNREFUSED',true,true,warmOwners,true,true,true]);
eq([cold.worker.id,cold.worker.actor.grounded,cold.worker.restored,cold.glError,cold.contextLost],[worker,true,true,0,false]);
assert(cold.worker.completedCycles>=duty.completedCycles);
eq(r.boots,[false,true].map(originStopped=>({fromServiceWorker:true,offline:true,originStopped,htmlSha256:assets['./']})));
const custodyAudit=json('visit-audit.json',r.visitAuditSha256);
checkColdCustody(r.custody,custodyAudit);
for(const file of ['counter.png','confirmed.png','saved.png','cold-counter.png']) {
  assert.match(r.screenshots[file],/^[a-f0-9]{64}$/);
  eq(get(file,r.screenshots[file]).subarray(0,8).toString('hex'),'89504e470d0a1a0a');
}
console.log(JSON.stringify({verified:true,candidateOnly:true,admitted:false,jobReady:false,poolCredit:false,source,sourceVersion,contract,scope,plot,
  worker,routePoints:route.length,fixtures:warmOwners.fixtures.length,roadCells:summary.roadCells,cycle:duty.completedCycles,handoff:expected,
  ledgerUnchanged:true,negativeControls:['wrong version','changed either worktable','incorrect floor'],phases,hashes},null,2));
