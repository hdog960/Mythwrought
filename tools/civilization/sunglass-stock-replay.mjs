// Pure q1463 evidence checks extracted from the frozen Sunglass verifier. No disk reads or approvals.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {seedSortingFor} from '../../src/civilization/original-seed-sorting.mjs';
import {saveFingerprint} from '../../src/persistence.mjs';
import {routePosition} from '../../src/civilization/workplace-citizen.mjs';
import {consecutiveVillageRoadStages,openVillagePlacementStage,villageCohortPlacementOutcome,
  villagePlacementReceiptReference,villagePlacementSiteWorldId} from '../../src/civilization/placement-stage.mjs';
import {buildReviewedHearthOverlay} from '../../src/civilization/reviewed-hearth-overlay.mjs';
import {resolveHearthCell} from '../../src/civilization/hearth-materializer.mjs';
import {BLOCK} from '../../src/voxel.mjs';
import {sourceVisualOccupancy,visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {nativeOwnerGeometry} from '../../tools/civilization/prestige-owner-claims.mjs';
import {sourceOwnerKeys} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {wholeShellWindowPolicy} from '../../tools/civilization/prestige-huge-shell-plan.mjs';
import {shopWarmFrameReady} from '../../tools/civilization/shop-warm-exterior-plan.mjs';
import {projectSourceEnvelopeBounds,fullSourceEnvelope,fullSourceComposition} from '../../tools/civilization/source-composition-screen.mjs';
import {assertForegroundActualBroadFrame} from '../../tools/civilization/prepare-foreground-clear-original.mjs';
import {terrainResident} from '../../tools/civilization/prestige-whole-source-terrain.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'), hash=x=>sha(JSON.stringify(x));
const digest=/^[a-f0-9]{64}$/, eq=assert.deepStrictEqual;
const add=origin=>at=>at.map((n,i)=>n+origin[i]);
const nearby=(p,q)=>Math.hypot(p[0]-q[0],p[2]-q[2])<=.18&&Math.abs(p[1]-q[1])<=.025;
export function checkRoleAndSave({report:r,pair,ledger,workday,manifest},restoredWorker,restoredSnapshot){
  const {scope,plot,warmOwners:w,handoff,seedWorkday}=r;
  const role=seedSortingFor(plot);
  assert(role&&['r1:greenhouse:desert:large:003','r1:greenhouse:enchanted-forest:large:003'].includes(plot.canonicalId));
  const {canonicalId,sourceVersion,origin}=plot, world=add(origin);
  const id=scope.site+':'+role.key+':seed-sorter',route=role.routeOffset.map(world),point=world(role.publicCell);
  const p=sha(pair.placement),q=sha(pair.paving);
  eq([r.source,r.sourceVersion,r.sourceContractSha256,r.placementSha256,r.pavingSha256],
    [canonicalId,sourceVersion,role.placementContractSha256,p,q]);
  eq(pair.scope,scope);
  assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));
  const stage=openVillagePlacementStage(pair.paving,scope).stage;
  eq(stage.plots,[plot]);
  eq(w.receipt,{placementSha256:p,pavedStageSha256:q,plots:[plot]});
  assert(w.road.length&&w.road.every(x=>x===71));
  for(const key of ['base','profile','manual14','pack2','pack3','pack5'])assert.match(w.banks[key],digest);
  eq(r.role,role);
  eq(r.nativeWorkers,[{contract:role,route,publicCell:point}]);
  eq(w.fixtures.length,role.fixtures.length);
  for(const [i,f] of role.fixtures.entries()){
    const x=w.fixtures[i];
    eq([x.at,x.asset,x.id,x.expected,x.facing],[world(f.at),f.asset??(f.block===2?'live:dirt':'live:stone'),f.numericId??f.block,f.numericId??f.block,f.orientation]);
  }
  for(const station of role.seedStations){
    const {fixture,waypoint}=station,s=r.closestStations[waypoint],f=role.fixtures[fixture];
    for(const k of Object.keys(station))eq(s[k],station[k]);
    eq(s.point,route[waypoint]);
    assert(s.mode==='grounded-actor'&&nearby(s.position,s.point));
    const hits=r.adjacentStations.find(x=>x.numericId===f.numericId).hits;
    assert(hits.some(x=>x.index===waypoint&&hash(x.at)===hash(world(f.at))));
  }
  const cycle=handoff.cycle;
  assert(Number.isSafeInteger(cycle)&&cycle>=1);
  eq(handoff,{canonicalId,sourceVersion,point,cycle});
  const trace=r.warmTrace;
  assert(trace[0].completedCycles===0&&trace.at(-1).completedCycles===cycle&&
    trace.every(x=>x.unloaded===false)&&trace.some(x=>x.grounded&&x.intent===role.intents.travel[0]));
  eq([...new Set(trace.map(x=>x.intent))],[role.intents.travel[0],role.intents.rest[0],role.intents.travel[1],role.intents.rest[1]]);
  for(const [worker,restored] of [[seedWorkday,false],[r.beforeHandoff.worker,false],[r.afterHandoff.worker,false],
    [restoredWorker,true],[restoredSnapshot.worker,true]]){
    eq([worker.id,worker.restored,worker.registrationRevision,worker.placementRevision,worker.completedCycles,
      worker.intent,worker.actor.grounded],[id,restored,1,1,cycle,role.intents.rest[0],true]);
    assert(nearby(worker.actor.position,route.at(-1)));
  }
  const offer=r.beforeHandoff.duty.offer;
  eq([offer.canonicalId,offer.sourceVersion,offer.point,offer.cycle,offer.service,offer.label,offer.sourceRevision],
    [canonicalId,sourceVersion,point,cycle,'seed-sorting',role.building,0]);
  eq(r.beforeHandoff.duty.handoff,null);
  for(const snap of [r.beforeHandoff,r.afterHandoff,restoredSnapshot]){
    eq(snap.acceptance.site,{...scope,isolated:true});
    eq(snap.acceptance.citizens,[id]);
    eq(snap.acceptance.tradeAvailable,false);
    if(snap!==restoredSnapshot)eq(snap.confirmationVisible,snap===r.beforeHandoff);
    const {seed,x,z,feet,onGround,creative}=snap.pose;
    // Stock centered seat tolerance covers grounded feet infinitesimally below integer Y.
    eq(seed,scope.seed);assert(centered(snap.pose,point));
    if(snap!==r.beforeHandoff)eq(snap.duty,{offer:null,handoff});
  }
  eq(r.confirmationMessage,'You confirm the seed sorting with the worker at '+role.building+'.');
  eq(r.saved,'World edits verified and saved');
  eq(saveFingerprint(workday.payload),workday.checksum);
  const movement=r.savedMovement;
  eq(JSON.parse(workday.payload),{version:1,id,placement:p,movement,handoff});
  assert(movement.completedCycles===cycle&&routePosition(movement,route[0],[route.slice(1),route.slice(0,-1).reverse()]));
  eq(restoredWorker.actor.position,movement.position);
  const place=villagePlacementReceiptReference(scope,p,'placement'),road=villagePlacementReceiptReference(scope,q,'road');
  const receipt=(i,source,claim,evidence,outcome)=>({revision:i+1,request:{actorId:'civ-builder',source,
    sourceRevision:'0',attemptId:claim,expectedRevision:i,evidence},claim,outcome});
  eq(ledger,{version:1,scope:JSON.stringify([villagePlacementSiteWorldId(scope),scope.generator,'combined-civ-placement-v1']),
    revision:2,state:JSON.stringify({settlement:scope.site}),receipts:[
      receipt(0,'civ:placement',scope.site,place,villageCohortPlacementOutcome(place,pair.placement)),
      receipt(1,'civ:road',scope.site+':road',road,road)]});
  assert.match(manifest.assets['./'],digest);
  eq(r.boots,[false,true].map(originStopped=>({fromServiceWorker:true,offline:true,originStopped,htmlSha256:manifest.assets['./']})));
}
const qualified=(scope,[placementSha256,pavedStageSha256])=>({
  active:true,naturalBirthAllowed:false,...scope,placementSha256,pavedStageSha256
});
function healthy(m){
  assert(m.enabled&&m.health===100&&!m.readonly&&!m.damaged&&m.gpuSafe&&Number.isFinite(m.elapsed)&&m.elapsed>=0);
}
export function checkPortraits(r,phases){
  const {role,plot}=r;
  for(const phase of phases){
    const images=r.views.filter(v=>v.phase===phase&&v.tracked);
    assert(images.length);
    for(const v of images){
      eq(v.sha256,r.screenshots[v.file]);
      eq(v.around,[{at:r.handoff.point},{at:add(plot.origin)(role.routeOffset.at(-1)).map(Math.floor)}]);
      const handoff=visualFrameHandoff(v.around,v.before.frame,{target:v.target,priorFrame:v.prior});
      assert(handoff.ready);eq(hash(handoff),hash(v.handoff));
      for(const s of [v.before,v.after]){
        const {mob,worker}=s;
        eq([worker.id,worker.restored,worker.actor.id,mob.tracked.species],
          [r.seedWorkday.id,phase==='cold',mob.tracked.id,r.seedWorkday.id]);
        assert(worker.actor.grounded&&mob.tracked.grounded&&mob.visible&&mob.drawn>0&&mob.drawCalls>0&&!mob.glError&&!mob.contextLost);
        assert(s.pose.onGround&&!s.pose.creative&&s.resident&&s.bodyClear&&!s.active&&s.offline);
      }
      eq(v.before.worker.actor.id,v.after.worker.actor.id);
    }
  }
}

function mountedRows(bp,plot){
  const {staticPlacements}=buildReviewedHearthOverlay(bp,plot.sourceVersion,{});
  eq(staticPlacements,bp.placements);
  const world=add(plot.origin),blocks={'live:dirt':BLOCK.DIRT,'live:stone':BLOCK.STONE,'live:wood':BLOCK.WOOD};
  return staticPlacements.map(c=>{
    const {asset,role}=c,at=world(c.at);
    if(Object.hasOwn(blocks,asset))return {at,role,asset,manual:false,id:blocks[asset]};
    assert(/^pack[234]:/.test(asset));
    const {numericId:id,orientation,variant}=resolveHearthCell(c);
    return {at,role,asset,manual:asset.startsWith('pack4:'),id,orientation,...(variant!=null?{variant}:{})};
  });
}
function checkOccupancy(rows,stage,occ){
  const ids=rows.map(x=>x.id),source=sourceVisualOccupancy(rows,ids);
  const cells=new Map(JSON.parse(stage.staged.pack2[0]).cells.map(c=>[c.slice(0,3).join(),c]));
  const pack2=rows.filter(x=>x.asset.startsWith('pack2:')).map(x=>{
    const c=cells.get(x.at.join());
    eq([c[3],c[4].id,c[4].rotation],[x.id,x.id,x.orientation]);return c;
  });
  assert(source.ok&&source.count===rows.length&&source.roof>0);
  eq(occ,{...source,mountedIdsSha256:hash(ids),
    manualSha256:hash(rows.filter(x=>x.manual).map(x=>[x.asset,x.orientation,x.variant??null])),
    pack3Sha256:hash(rows.filter(x=>x.asset.startsWith('pack3:')).map(x=>[x.asset,x.id,x.orientation])),
    pack2Count:pack2.length,pack2Sha256:hash(pack2),savedPack2Sha256:sha(stage.staged.pack2[0]),
    road:stage.road.map(x=>x.state.id)});
}
function centered(p,seat){
  return p.onGround&&!p.creative&&Math.hypot(p.x-seat[0]-.5,p.z-seat[2]-.5)<.025&&Math.abs(p.feet-seat[1])<.025;
}
function checkSample(d,q,seat){
  healthy(d.mob);eq(d.qualification,q);
  assert(d.monitor.samples>0&&!d.monitor.fault&&d.mob.elapsed===d.health.elapsed&&d.monitor.minHealth===100&&d.monitor.maxHealth===100);
  eq([d.health.health,d.coldHealth,d.monitor.firstHealth,d.pose.seed,d.pose.creative,d.visible,d.activeFlight,d.lease,d.faults],
    [100,'ready',100,q.seed,false,true,false,true,[]]);
  assert(!d.health.incident&&!d.shopOnlyReadiness.incident);
  if(seat)assert(d.menuClosed&&d.bodyClear&&d.resident&&centered(d.pose,seat));
}
export const head='50db024add3aa49f65a4ae6c3578d0b962979f4d',goPin='604f8bf5faaba06201af2d0ee9e35749d421dbf8b6fb15f2a25eb10ed08d1cf4';
export const seals={sunglass:'81c018baf0af9b46bae2b6dc200692650bc77ec47c1af8ca77ae9abbc1043609',
  moonwillow:'bee12ea5b2cae2e13719ab0c769c2e819e0a4e58898fd038991681ce6af799ec'};
export function png(bytes,pin){
  eq(sha(bytes),pin,'PNG digest');assert(bytes.length>1000);
  eq(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  eq(bytes.subarray(12,16).toString(),'IHDR');
  eq(bytes.subarray(-8,-4).toString(),'IEND');
  return {width:bytes.readUInt32BE(16),height:bytes.readUInt32BE(20)};
}
export function readSite(key,load) {
  assert(['sunglass-A2','sunglass-B'].includes(key));
  const b=load('GO.json');eq(sha(b),goPin,'Exact Root GO transcription required');
  const g=JSON.parse(b);
  eq([g.schema,g.head,g.revision,g.officialCount,g.ownerReviewBy,g.localCurrentSnapshot,g.historicalOnly],
     ['lane08.root-go-transcription.v1',head,1463,700,'Root',false,1454]);
  const pin=g.reservations.find(r=>r.key===key);
  eq([pin.fresh,pin.ownerReviewReportedByRoot],[true,{selfOnly:true,foreign:0}]);
  eq(pin.key,key);
  const files={};
  for(const [f,d]of Object.entries(pin.members)){
    const buf=load(key+'/'+f);eq(sha(buf),d,'Changed native '+f);files[f.slice(0,-5)]=JSON.parse(buf);
  }
  return {pin,files,key};
}
export function checkNative({key,pin:p,files}){
  const {contract,role,geometry:g,columns:c,pair,native:n,camera,screen}=files;
  const {plot,scope}=p,bp=files['original-source'];
  eq([p.key,p.leg,p.fresh],[key,key.split('-')[1],true]);
  eq(plot.canonicalId,'r1:greenhouse:desert:large:003');
  eq([plot.canonicalId,plot.sourceVersion,plot.turns],[bp.id,hash(bp),0]);
  eq(role,seedSortingFor(plot));eq([hash(role),hash(contract),role.placementContractSha256],[p.roleSha256,p.placementContractSha256,p.placementContractSha256]);
  eq([role.occupation,role.publicService,role.settlement,role.seedStations.length],['seed-sorter','seed-sorting','town',key.startsWith('sunglass-')?4:3]);
  eq([screen.queueRevision,screen.authorized,screen.reserved],[1454,false,false]);
  eq([n.results.length,n.site.id,n.site.classification,n.site.biome,n.seed,n.generator,n.saveUnchanged,n.productionQualified],
    [1,scope.site,'town',bp.biome,scope.seed,scope.generator,true,false]);
  const [result]=n.results,t=result.accepted;
  eq([result.canonicalId,result.sourceVersion,result.state,t.origin,t.turns],[bp.id,p.version,'native-placement',plot.origin,0]);
  const signed=nativeOwnerGeometry(pair,contract,t.institutionRoad.course);
  const stage=openVillagePlacementStage(pair.paving,scope).stage;
  const expected=[sha(pair.placement),sha(pair.paving)];
  eq([pair.scope,stage.plots,stage.road],[scope,[plot],p.nativePavers]);eq([t.stageSha256,t.pavedStageSha256],expected);
  const path=t.publicApproachCourse;
  eq([path.scope,path.plot,path.contractSha256,path.placementSha256,path.companionPavingSha256,path.mountedImageSha256],
    [scope,plot,p.placementContractSha256,...expected,hash(openVillagePlacementStage(pair.placement,scope).stage.staged)]);
  eq(g.signed,signed);eq(g.geometry,{...signed,road:g.geometry.road});eq(g.pavers,stage.road);
  eq([g.geometrySha256,g.signedGeometrySha256,g.extraPavers,g.reservation],[p.geometrySha256,p.signedGeometrySha256,0,false]);
  const xz=([x,,z])=>[x,z].join(), cols=new Set(g.geometry.road.map(xz));
  eq(cols.size,p.exclusionListSize);eq(g.geometry.road.length,cols.size);
  for(const k of signed.road)assert(cols.has(xz(k)));
  const [ox,,oz]=plot.origin,[w,,d]=contract.dimensions;
  for(let x=ox;x<ox+w;x++)for(let z=oz;z<oz+d;z++)cols.add(x+','+z);
  eq([cols.size,c.fullDistinctXZ,c.fullXZ.length],[p.unionXZ,p.unionXZ,p.unionXZ]);
  eq(cols,new Set(c.fullXZ.map(r=>r.join())));for(const e of c.edited)assert(cols.has(e.xz.join()));
  const a=g.access,obs=a.observer,worker=a.worker,world=at=>at.map((n,i)=>n+plot.origin[i]);
  eq([a.scope,a.plot,a.authority,a.installed,a.poolCredit,a.landmarkCheck.protectedCells,a.landmarkCheck.protectedColumns],[scope,plot,false,false,false,[],[]]);
  eq([worker.id,worker.route,worker.publicCell,worker.fixtures],[scope.site+':'+role.key+':seed-sorter',role.routeOffset.map(world),world(role.publicCell),role.fixtures.map(f=>({...f,point:world(f.at)}))]);
  for(const way of [worker.outward,worker.returning])eq([way.ok,way.grounded,way.reached],[true,true,worker.route.length]);
  for(const leg of [path.winner,a.road.walk,a.publicApproach.placement,a.publicApproach.paved,a.customer])assert(leg.forward.ok&&leg.reverse.ok);
  eq([a.customer.distinctAtService,obs.hostedVisitPreflight,obs.seedStations,obs.exteriorSeats,obs.missing,obs.risks,obs.continueUnloaded],[true,true,role.seedStations,p.seats,[],[],false]);
  assert(obs.terminalProtected&&a.customer.disjointWorkerLane);
  assert(obs.rays.length&&obs.rays.every(y=>y.unobstructed));
  const rows=mountedRows(bp,plot),owners=sourceOwnerKeys(rows),plan=camera.plan;
  eq([camera.scope,camera.plot,camera.pairSha256,camera.nativeSha256,camera.ownerWindowPolicy],[scope,plot,p.pairSha256,p.nativeSha256,wholeShellWindowPolicy(rows)]);
  eq([plan.ready,plan.uncovered,plan.rowsSha256,plan.owners,owners.length,plan.views.map(s=>s.seat)],[true,[],hash(rows),owners,p.predictedOwners,p.seats]);
  assert(camera.cameraPass&&camera.rechecked&&camera.occupancy.ok&&camera.checks.length===p.views&&camera.checks.every(v=>v.foreground.pass&&v.foreground.clear===20&&v.grounded&&v.dry&&v.centerRay.source));
  return {key,p,scope,plot,role,stage,rows,owners,pair,expected,plan,cols,seal:seals[key.split('-')[0]]};
}
export function checkNativeWarm(c,view,warm,load,index,priorFrame,workday=null){
  const {last,steps,stock,elapsedMs}=warm;
  eq([warm.index,warm.seat,warm.target,warm.phase,warm.nativeLimit,warm.stallLimit,warm.visualAccepted],
    [index,view.seat,view.target,'stock-only',105000,32000,false]);
  eq([load.index,load.nativePrewarmMs,load.priorFrame,load.credit],[index,elapsedMs,priorFrame,false]);
  let t=0,f=warm.prior,best=Infinity;
  for(const step of steps){
    assert(step.frame>f&&step.elapsedMs>t&&step.elapsedMs-t<warm.stallLimit&&step.elapsedMs<warm.nativeLimit);
    const pending=step.missing.length+step.absent.length;
    assert((pending<best||step.complete)&&step.complete===(step===steps.at(-1)));
    assert(step.wanted.length&&new Set(step.wanted).size===step.wanted.length);
    assert(step.missing.every(k=>step.wanted.includes(k))&&new Set(step.missing).size===step.missing.length);
    eq(step.absent,view.countable.filter(k=>!step.wanted.includes(k)));best=pending;
    eq([step.health,step.lease],[100,true]);t=step.elapsedMs;f=step.frame;
  }
  eq(steps.at(-1),{frame:last.frame.frame,elapsedMs,wanted:last.frame.wanted,missing:[],absent:[],health:100,lease:true,complete:true});
  eq(stock,[...new Set(last.frame.wanted)].sort());
  assert(stock.length&&last.frame.frame<=load.loadPrior&&priorFrame>=load.loadPrior);
  assert(view.countable.every(owner=>stock.includes(owner)));
  eq([last.bodyResident,last.bodyClear,last.flight,last.menu,last.workday,last.frame.pending],[true,true,false,true,workday,[]]);
  eq([last.frame.pose.seed,last.frame.pose.onGround,last.frame.pose.creative,last.frame.graphics.shaderReady,last.frame.graphics.lost,last.frame.graphics.faults],[c.scope.seed,true,false,true,false,[]]);
  eq([last.pose.x,last.pose.z,last.pose.feet],[last.frame.pose.x,last.frame.pose.z,last.frame.pose.feet]);
  assert(!last.monitor.fault&&last.monitor.samples>0);
  eq([last.monitor.firstHealth,last.monitor.minHealth,last.monitor.maxHealth],[100,100,100]);
  assert(!last.frame.transparentDrawFaults?.length&&stock.every(owner=>last.frame.resident.includes(owner)));
  const [placementSha256,pavedStageSha256]=c.expected;
  assert(terrainResident({scope:c.scope,seat:view.seat,stock,receipt:{placementSha256,pavedStageSha256}},last,false));
}
export function readVisual({key,plan},load){
  const get=f=>load(key+'-visual/'+f),raw=get('visual-only.json'),bound=get('bound-plan.json');
  return {v:JSON.parse(raw),visualSha256:sha(raw),plan:JSON.parse(bound),planPin:sha(bound),
    keep:JSON.parse(get('retained.json')),ledgers:['before','after'].map(k=>get(k+'-ledger.json')),
    images:plan.views.map((_,i)=>get('segment-'+i+'.png'))};
}
export function frameProof(ctx,plan,p,f,prior){
  const {rows,scope}=ctx;
  assert(centered(f.pose,p.seat)&&f.pose.seed===scope.seed&&f.camera.aspect===plan.aspect);
  assert(!f.transparentDrawFaults?.length);
  const witness=visualFrameHandoff(rows,f,{target:p.target,priorFrame:prior});
  assert(shopWarmFrameReady(witness,'complete-union')&&!witness.offscreen.length&&!witness.missing.length&&
    !witness.pending.length&&!witness.notDrawn.length&&witness.expected.length);
  assert(p.countable.length&&p.countable.every(k=>witness.expected.includes(k)));
  if(p.targetOwner)assert(witness.expected.includes(p.targetOwner)&&f.drawn.includes(p.targetOwner));
  const envelope=p.kind?null:projectSourceEnvelopeBounds(rows,f.camera);
  if(!p.kind){
    assertForegroundActualBroadFrame(plan,rows,p,f,plan.viewport);
    assert(fullSourceEnvelope(envelope)&&fullSourceComposition(envelope));
  }
  return {witness,stable:true,centered:true,missingFromPlan:[],envelope};
}
export function checkVisual(c,b,data){
  const {p,key,scope,plot,rows,seal,owners,stage,expected}=c,{v,keep,plan,planPin}=data;
  const q=qualified(scope,expected);
  eq(plan,{...c.plan,manifestSha256:seal});
  const ownerBasis={transcriptionSha256:goPin,recordSha256:hash(p),reviewedBy:'Root',reported:{selfOnly:true,foreign:0},localSnapshotChecked:false};
  for(const doc of [v,keep]){
    eq([doc.head,doc.queueRevision,doc.scope,doc.plot,doc.ownerPin,doc.ownerBasis,doc.pairSha256,doc.nativeSha256,doc.serviceSha256],
       [head,1463,scope,plot,goPin,ownerBasis,p.pairSha256,p.nativeSha256,b.reportSha256]);
    eq([doc.visualOnly,doc.priorRoleReplayed,doc.saveInvoked,doc.tradeInvoked,doc.admitted,doc.poolCredit,doc.imageReviewPending,doc.qualification],
       [true,false,false,false,false,false,true,q]);
    assert(!doc.failure);
    if(b.supplement){
      eq([doc.recoveryReportSha256,doc.recoveryEvidence.serviceSha256,doc.recoveryEvidence.stockClosedCustodyPass,doc.recoveryEvidence.independentReviewPending],[b.recoveryReportSha256,b.reportSha256,false,true]);
      eq(doc.recoveryEvidence.serviceVerificationSha256,doc.serviceVerificationSha256);
    }
  }
  eq([keep.success,keep.originClosed,keep.profileReuse,keep.qualificationEnv,keep.workdayWrites,keep.errors,keep.boundPlanSha256,keep.visualSha256,keep.manifestPin],
    [true,'ECONNREFUSED',false,'1',[],[],planPin,data.visualSha256,seal]);
  eq(keep.before,keep.after);
  for(const x of data.ledgers)eq(x,b.ledger);
  const o=b.r.warmOwners;
  eq([keep.before.ledger,keep.before.workday,keep.before.owners.receipt,keep.before.owners.banks,keep.before.owners.road],
    [sha(b.ledger),null,o.receipt,o.banks,o.road]);
  eq([v.site,v.placementSha256,v.pavingSha256,v.sourceSha256,v.rowsSha256,v.planHash,v.cameraFileSha256,v.manifestSha256,v.canvas],
    [key,...expected,plot.sourceVersion,hash(rows),hash(plan),p.cameraSha256,seal,plan.viewport]);
  eq([v.wholeShellCredit,v.stockFramesAltered,v.coverageMode,v.captured.length,v.owners],[false,false,'complete-union',plan.views.length,owners]);
  eq(v.visualUnion,{coverageMode:'complete-union',owners,covered:owners,uncovered:[],reviewPending:true,wholeShellCredit:false});
  checkOccupancy(rows,stage,v.occupancy);eq(v.occupancy,v.finalOccupancy);
  assert(v.checks.length>=2);
  for(const d of v.checks)checkSample(d,q);
  const union=Array.from({length:6},()=>new Set()),images=[];
  assert(v.captured.length>=2&&v.captured.length<=6);
  for(const [i,view]of v.captured.entries()){
    const u=plan.views[i],f=view.imageName;
    checkNativeWarm(c,u,v.nativePrewarm[i],v.loads[i],i,view.priorFrame);
    eq([view.label,view.kind,view.seat,view.target,view.faults,view.sustained.length,view.samples.length,f],
      [u.label,u.kind,u.seat,u.target,[],4,4,'segment-'+i+'.png']);
    eq(png(data.images[i],view.imageSha256),plan.viewport);
    images.push([f,view.imageSha256]);
    eq(view.sustained.at(-1),view.frame);
    let prev=view.priorFrame;
    for(const [j,raw]of [...view.sustained,view.preFrame,view.postFrame].entries()){
      assert(Number.isSafeInteger(raw.frame)&&(j===4?raw.frame>=prev:raw.frame>prev),'Frame order');
      prev=raw.frame;
      const judged=frameProof(c,plan,u,raw,view.priorFrame);
      if(j===3)eq(view.witness,judged.witness);
      if(j>=4)eq(j===4?view.pre:view.post,judged);
      for(const owner of judged.witness.expected)union[j].add(owner);
    }
    for(const d of [...view.samples,view.before,view.after])checkSample(d,q,u.seat);
  }
  for(const s of union)eq([...s].sort(),owners);
  eq(keep.images,images);
  eq(new Set(images.map(x=>x[1])).size,images.length);
  return {views:images.length,images:Object.fromEntries(images),unionCounts:union.map(s=>s.size),ownerCount:owners.length,
    planPin,visualSha256:data.visualSha256,directImageReview:'pending Root',wholeShellCredit:false};
}
export {qualified,checkSample,healthy,sha,hash};
