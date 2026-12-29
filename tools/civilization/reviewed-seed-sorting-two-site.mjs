import {freshSeedSortingFor,verifyFreshSeedSorting} from './reviewed-fresh-seed-sorting.mjs';
import {reviewedSunfenColdImage} from './sunfen-cold-supplement.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {seedSortingFor} from '../../src/civilization/original-seed-sorting.mjs';
import {saveFingerprint} from '../../src/persistence.mjs';
import {routePosition} from '../../src/civilization/workplace-citizen.mjs';
import {consecutiveVillageRoadStages,openVillagePlacementStage,villageCohortPlacementOutcome,
  villagePlacementReceiptReference,villagePlacementSiteWorldId} from '../../src/civilization/placement-stage.mjs';
import {checkKnownColdCustody} from '../../tests/helpers/civ-prestige-known-cold-custody.mjs';
import {buildReviewedHearthOverlay} from '../../src/civilization/reviewed-hearth-overlay.mjs';
import {resolveHearthCell} from '../../src/civilization/hearth-materializer.mjs';
import {BLOCK} from '../../src/voxel.mjs';
import {verifyHugeShellActual,wholeShellWindowPolicy} from './prestige-huge-shell-plan.mjs';
import {sourceOwnerKeys} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {sourceVisualOccupancy,visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {shopWarmFrameReady} from './shop-warm-exterior-plan.mjs';
import {coldLimit} from "./workday-observer.mjs";
import {nativeOwnerGeometry} from './prestige-owner-claims.mjs';

const sha=b=>createHash('sha256').update(b).digest('hex'), hash=x=>sha(JSON.stringify(x));
const digest=/^[a-f0-9]{64}$/, eq=assert.deepStrictEqual;
const reservationPin='017824f14f1dc756b901bb504257a22179d6613a95ac6b192a27228a69f31026';
// Historical A evidence predates measured qualification. Only the committed report can use that protocol.
const prior=new Map([
  ['r1:greenhouse:temperate:large:004','faefc0fea0c6cdd63d4f5090f565b1f2f8f5204067fb665f700dd04d80f50020'],
  ['r1:greenhouse:mountain:large:003','c2476a8e87bdc313e4234d4848108811548c679a8cc8a736edee9f3e3e76f891']
]);
const screenshots={counter:'counter.png',confirmed:'confirmed.png',saved:'saved.png',coldCounter:'cold-counter.png'};
const add=origin=>at=>at.map((n,i)=>n+origin[i]);
const nearby=(p,q)=>Math.hypot(p[0]-q[0],p[2]-q[2])<=.18&&Math.abs(p[1]-q[1])<=.025;
export function reviewedSeedSortingFor(entry){
  if(['r1:greenhouse:desert:large:003','r1:greenhouse:enchanted-forest:large:003','r1:greenhouse:mountain:medium:002'].includes(entry?.canonicalId))return freshSeedSortingFor(entry);
  if(!prior.has(entry?.canonicalId)||entry.role!=='seed-sorter'||entry.classes?.length!==1||
    entry.classes[0]!=='town'||entry.biome!==entry.canonicalId.split(':')[2]||!entry.placement)return;
  const role=seedSortingFor(entry);
  if(role&&role.placementContractSha256===hash(entry.placement))return role;
}

function reader(readArtifact){
  const pins=new Set();
  const bytes=async pin=>{
    assert.match(pin,digest);
    const b=Buffer.from(await readArtifact(pin));
    assert.equal(sha(b),pin,'Artifact differs from the requested digest');
    pins.add(pin);
    return b;
  };
  const png=async pin=>{
    const b=await bytes(pin);
    assert(b.length>1000&&b.subarray(0,8).toString('hex')==='89504e470d0a1a0a');
  };
  return {pins,bytes,png,json:async p=>JSON.parse(await bytes(p))};
}

// This checks the actual workday and recovered owner data only. It cannot approve a writer row.
export function checkSeedSortingWorkday({report:r,pair,ledger,workday,visitAudit,manifest}){
  const {scope,plot,warmOwners:w,cold:c,handoff,seedWorkday}=r;
  const role=seedSortingFor(plot);
  assert(role&&(prior.has(plot.canonicalId)||(plot.canonicalId==='r1:greenhouse:mountain:medium:002'&&plot.sourceVersion==='d040f50f9d5cde4c7516fba17b50e0295da56ca5bb56fe485151817dfdfc150c')));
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
  eq(c.owners,w);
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
    [c.worker,true],[c.snapshot.worker,true]]){
    eq([worker.id,worker.restored,worker.registrationRevision,worker.placementRevision,worker.completedCycles,
      worker.intent,worker.actor.grounded],[id,restored,1,1,cycle,role.intents.rest[0],true]);
    assert(nearby(worker.actor.position,route.at(-1)));
  }
  const offer=r.beforeHandoff.duty.offer;
  eq([offer.canonicalId,offer.sourceVersion,offer.point,offer.cycle,offer.service,offer.label,offer.sourceRevision],
    [canonicalId,sourceVersion,point,cycle,'seed-sorting',role.building,0]);
  eq(r.beforeHandoff.duty.handoff,null);
  for(const snap of [r.beforeHandoff,r.afterHandoff,c.snapshot]){
    eq(snap.acceptance.site,{...scope,isolated:true});
    eq(snap.acceptance.citizens,[id]);
    eq(snap.acceptance.tradeAvailable,false);
    eq(snap.confirmationVisible,snap===r.beforeHandoff);
    const {seed,x,z,feet,onGround,creative}=snap.pose;
    eq([seed,Math.floor(x),Math.floor(feet),Math.floor(z),onGround,creative],[scope.seed,...point,true,false]);
    if(snap!==r.beforeHandoff)eq(snap.duty,{offer:null,handoff});
  }
  eq(r.confirmationMessage,'You confirm the seed sorting with the worker at '+role.building+'.');
  eq(c.handoff,handoff);
  eq(r.saved,'World edits verified and saved');
  eq(saveFingerprint(workday.payload),workday.checksum);
  const movement=r.savedMovement;
  eq(JSON.parse(workday.payload),{version:1,id,placement:p,movement,handoff});
  assert(movement.completedCycles===cycle&&routePosition(movement,route[0],[route.slice(1),route.slice(0,-1).reverse()]));
  eq(c.worker.actor.position,movement.position);
  const place=villagePlacementReceiptReference(scope,p,'placement'),road=villagePlacementReceiptReference(scope,q,'road');
  const receipt=(i,source,claim,evidence,outcome)=>({revision:i+1,request:{actorId:'civ-builder',source,
    sourceRevision:'0',attemptId:claim,expectedRevision:i,evidence},claim,outcome});
  eq(ledger,{version:1,scope:JSON.stringify([villagePlacementSiteWorldId(scope),scope.generator,'combined-civ-placement-v1']),
    revision:2,state:JSON.stringify({settlement:scope.site}),receipts:[
      receipt(0,'civ:placement',scope.site,place,villageCohortPlacementOutcome(place,pair.placement)),
      receipt(1,'civ:road',scope.site+':road',road,road)]});
  eq([c.originState,c.offline,c.glError,c.contextLost,c.sameWorker,c.exactOwners,c.exactLedger,c.exactInitialWorkday],
    ['ECONNREFUSED',true,0,false,true,true,true,true]);
  assert.match(manifest.assets['./'],digest);
  eq(r.boots,[false,true].map(originStopped=>({fromServiceWorker:true,offline:true,originStopped,htmlSha256:manifest.assets['./']})));
  checkKnownColdCustody(r.custody,visitAudit);
  eq([r.installed,r.verified,r.installedFunctional,r.candidateOnly,r.admitted,r.poolCredit,r.errors],[true,true,true,true,false,false,[]]);
}

const qualified=(scope,[placementSha256,pavedStageSha256])=>({
  active:true,naturalBirthAllowed:false,...scope,placementSha256,pavedStageSha256
});
function healthy(m){
  assert(m.enabled&&m.health===100&&!m.readonly&&!m.damaged&&m.gpuSafe&&Number.isFinite(m.elapsed)&&m.elapsed>=0);
}
function checkFresh(r,a,manifest,reservation,guard){
  const {scope,plot,role}=r, q=qualified(scope,[r.placementSha256,r.pavingSha256]);
  eq([r.head,r.queue,r.rootAuthorizationSha256,r.ownerGuardSha256,r.claimsSha256,r.ownersSha256],
    [reservation.head,reservation.revision,reservationPin,a.self,reservation.claimsSha256,reservation.ownersSha256]);
  eq([r.geometrySha256,r.geometryFileSha256,r.roleSha256,r.cameraSha256,r.routeProofSha256,r.columns],
    [guard.geometrySha256,a.geometry,hash(role),a.camera,a.route,guard.fullColumns]);
  eq([r.qualificationEnv,r.trades,r.actorFramesTracked,r.originClosed,r.settingsSave],['1',[],true,'ECONNREFUSED',r.saved]);
  eq(r.prestigeQualification,['warm','cold'].map(phase=>({phase,...q})));
  eq(r.bootTiming.map(x=>x.phase),['warm','cold']);
  assert(r.coldReadyMs===r.bootTiming[1].readyMs&&r.coldReadyMs>0&&r.coldReadyMs<=r.coldWorkerMs&&r.coldWorkerMs<coldLimit);
  for(const tag of ['warm-ready','grounded-visitor','workday-complete','before-visitor-confirmation',
    'after-visitor-confirmation','settings-saved','cold-ready','cold-grounded-worker','cold-complete'])
    assert(r.healthChecks.some(x=>x.tag===tag&&x.phase===(tag.startsWith('cold-')?'cold':'warm')));
  for(const d of r.healthChecks){
    healthy(d.mob);
    assert(d.mob.elapsed===d.elapsed&&d.continuity.samples>0&&!d.continuity.fault&&!d.incident);
    eq([d.health,d.coldHealth,d.online,d.qualified,d.lease,d.faults,d.pose.creative,d.pose.seed],[100,'ready',false,true,true,[],false,scope.seed]);
  }
  eq(r.cold.finalHealth,r.healthChecks.at(-1));
  eq(r.coldCache,r.warmCache);
  const cache=r.coldCache;
  assert(!cache.online&&cache.controller===r.custody.origin+'/sw-m5.js');
  for(const key of ['./','./src/main.mjs','./src/civilization/original-seed-sorting.mjs',
    './src/civilization/desert-village-workplaces.mjs','./src/civilization/workplace-citizen.mjs',
    './src/civilization/prestige-qualification-ecology.mjs',
    './assets/civilization/ordinary-desert-production/services/'+plot.sourceVersion+'.json.gz']){
    assert.match(cache.entries[key],digest);eq(cache.entries[key],manifest.assets[key]);
  }
  for(const phase of ['warm','cold']){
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

async function checkSite(entry,role,s,reservation,a,reader){
  const {json,png}=reader;
  const root=reservation.reservations.find(x=>x.owner===entry.canonicalId&&x.site===a.site);
  assert(root&&root.visualOnly===(a.label==='A'));
  const scope={site:root.site,seed:root.seed,generator:'mythwrought-world-ascension-v120'};
  const plot={canonicalId:root.owner,sourceVersion:root.version,origin:root.origin,turns:0};
  const expected=[root.placementSha256,root.pavingSha256];
  eq([plot.canonicalId,plot.sourceVersion,root.placementContractSha256,root.turns],[role.canonicalId,role.sourceVersion,role.placementContractSha256,0]);
  eq([a.pair,a.native,a.route,a.camera],[root.pairSha256,root.nativeReportSha256,root.routeProofSha256,root.cameraPlanSha256]);
  const pair=await json(a.pair),native=await json(a.native),route=await json(a.route),camera=await json(a.camera);
  eq(pair.scope,scope);eq([sha(pair.placement),sha(pair.paving)],expected);
  assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));
  const base=openVillagePlacementStage(pair.placement,scope).stage,stage=openVillagePlacementStage(pair.paving,scope).stage;
  eq(stage.plots,[plot]);eq(stage.road.map(x=>x.at),root.nativeRoad);
  eq(s,{...scope,classification:'town',biome:entry.biome,turns:0,origin:plot.origin,placementAuthority:'ordinary',servicePath:'ordinary',
    placementSha256:expected[0],pavingSha256:expected[1],runtimeDependenciesSha256:a.manifest,baselineSha256:hash(base.before)});
  const [n]=native.results,approach=n.accepted.publicApproachCourse;
  eq([native.results.length,n.canonicalId,n.sourceVersion,n.state,native.saveUnchanged,native.productionQualified,native.site.id,native.site.biome,native.site.classification],
    [1,plot.canonicalId,plot.sourceVersion,'native-placement',true,false,scope.site,entry.biome,'town']);
  eq([n.accepted.origin,n.accepted.stageSha256,n.accepted.pavedStageSha256,approach.companionPavingSha256],[plot.origin,...expected,expected[1]]);
  assert(approach.scope.site===scope.site&&approach.winner.forward.ok&&approach.winner.reverse.ok);
  const guard=await json(a.self),g=await json(a.geometry);
  eq([guard.scope,guard.plot,guard.head,guard.queueRevision,guard.snapshotSha256,guard.archiveSha256,guard.rootReceiptSha256],
    [scope,plot,reservation.head,1454,reservation.claimsSha256,reservation.ownersSha256,reservationPin]);
  eq([guard.reservationSha256,guard.rootReview,guard.exactSelfOnly,guard.foreign,guard.extraPaving,guard.geometryFileSha256],
    [hash(root),root.rootReview,true,0,0,a.geometry]);
  const ref={owner:root.owner,version:root.version,origin:root.origin,turns:0,pairSha256:a.pair};
  eq([guard.fullReview.existing,guard.fullReview.conflicts,guard.fullReview.hints,guard.fullReview.unresolved],[[ref],[],[],[]]);
  eq(guard.rawReview.conflicts.map(x=>x.reason).sort(),['plot-plot','plot-road']);
  for(const {at,reason,...row} of guard.rawReview.conflicts)eq(row,ref);
  eq([guard.rawReview.hints,guard.rawReview.unresolved,guard.rawReview.existing],[[],[],[]]);
  eq(g.signed,nativeOwnerGeometry(pair,entry.placement,n.accepted.institutionRoad.course));eq(g.geometry,{...g.signed,road:root.road});
  eq(g.geometry,Object.fromEntries(Object.keys(g.geometry).map(k=>[k,root[k]])));
  eq(g.geometry.road,root.road);eq(g.pavers,stage.road);
  eq([g.columns.distinct,guard.fullColumns,g.geometrySha256,guard.geometrySha256,guard.fullReview.geometrySha256],
    [root.rootReview.columns,root.rootReview.columns,...Array(3).fill(root.reviewedGeometrySha256)]);
  eq([route.worker.stations,route.landmarks.protectedColumns,route.landmarks.protectedCells],[role.seedStations,[],[]]);
  eq([route.unchangedFullGeometry,route.extraPavers,route.actual,route.commerce,route.geometrySha256,route.roleSha256,route.customer.disjoint],
    [true,0,false,false,root.reviewedGeometrySha256,hash(role),true]);
  for(const key of ['road','approach','customer'])assert(route[key].forward.ok&&route[key].reverse.ok);
  for(const v of [route.worker.outward,route.worker.returning])assert(v.grounded&&v.ok&&v.reached===route.worker.waypoints&&v.reached===role.routeOffset.length);
  eq(g.access.observer.exteriorSeats,camera.plan.views.map(v=>v.seat));
  assert(camera.cameraPass&&camera.rechecked&&camera.occupancy.ok&&camera.checks.every(v=>v.foreground.pass&&v.foreground.clear===20&&v.grounded&&v.dry));
  const r=await json(a.report),manifest=await json(a.manifest);
  eq([r.scope,r.plot,r.pairSha256,r.nativeReportSha256,r.manifestSha256,r.visitAuditSha256],[scope,plot,a.pair,a.native,a.manifest,a.visitAudit]);
  eq([r.ledgerBeforeSha256,r.ledgerSha256,r.cold.ledgerSha256,a.coldLedger],[a.ledger,a.ledger,a.ledger,a.ledger]);
  eq([r.workdaySha256,r.cold.workdaySha256,a.coldWorkday],[a.workday,a.workday,a.workday]);
  eq(r.warmOwners.road,stage.road.map(x=>x.state.id));
  if(a.label==='A')eq(a.report,prior.get(entry.canonicalId));
  else checkFresh(r,a,manifest,reservation,guard);
  checkSeedSortingWorkday({report:r,pair,ledger:await json(a.ledger),workday:await json(a.workday),visitAudit:await json(a.visitAudit),manifest});
  for(const [key,file] of Object.entries(screenshots))eq(a[key],r.screenshots[file]);
  for(const pin of Object.values(r.screenshots))await png(pin);
  return {camera,scope,plot,stage,expected,r};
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
async function checkExterior(bp,a,site,reader,head,entry){
  const {json,bytes}=reader,{camera,scope,plot,stage,expected,r}=site,q=qualified(scope,expected);
  const plan=await json(a.plan),v=await json(a.visual),review=await json(a.visualReview),keep=await json(a.retained);
  const manifest=await json(a.visualManifest),rows=mountedRows(bp,plot),owners=sourceOwnerKeys(rows);
  const closure=Object.entries(manifest.assets).filter(([n])=>n.startsWith('./src/')||n==='./assets/civilization/alpha-1515-scope.mjs')
    .sort(([a],[b])=>a.localeCompare(b));
  eq(hash(closure),entry.prefabDependenciesSha256);
  if(a.label==='B')eq(a.visualManifest,a.manifest);
  eq(plan,{...camera.plan,manifestSha256:a.visualManifest});
  eq([plan.rowsSha256,plan.owners,plan.ready,plan.uncovered,camera.ownerWindowPolicy],
    [hash(rows),owners,true,[],wholeShellWindowPolicy(rows)]);
  eq([v.head,v.scope,v.plot,v.ownerPin,v.pairSha256,v.nativeSha256,v.rowsSha256,v.owners,v.cameraFileSha256,v.planHash,v.manifestSha256],
    [head,scope,plot,a.self,a.pair,a.native,plan.rowsSha256,owners,a.camera,hash(plan),a.visualManifest]);
  eq([v.placementSha256,v.pavingSha256],expected);
  eq([keep.head,keep.scope,keep.plot,keep.ownerPin,keep.pairSha256,keep.nativeSha256,keep.manifestPin,keep.visualSha256,keep.boundPlanSha256],
    [head,scope,plot,a.self,a.pair,a.native,a.visualManifest,a.visual,a.plan]);
  for(const doc of [v,keep])eq([doc.queueRevision,doc.visualOnly,doc.priorRoleReplayed,doc.saveInvoked,doc.tradeInvoked,doc.admitted,doc.poolCredit],
    [1454,true,false,false,false,false,false]);
  eq([keep.profileReuse,keep.success,keep.originClosed,keep.qualificationEnv,keep.qualification,keep.workdayWrites,keep.errors],
    [false,true,'ECONNREFUSED','1',q,[],[]]);
  eq(keep.before,keep.after);
  eq([keep.before.ledger,keep.before.workday,keep.before.owners.receipt,keep.before.owners.banks,keep.before.owners.road],
    [a.ledger,null,r.warmOwners.receipt,r.warmOwners.banks,r.warmOwners.road]);
  eq([v.wholeShellCredit,v.stockFramesAltered,v.coverageMode,v.captured.length],[false,false,'complete-union',plan.views.length]);
  assert(!v.failure&&v.captured.length>=2);
  checkOccupancy(rows,stage,v.occupancy);eq(v.occupancy,v.finalOccupancy);
  const images=new Map();
  for(const [i,view] of v.captured.entries()){
    const p=plan.views[i],pin=view.imageSha256;
    eq([view.imageName,view.sustained.length,view.samples.length,view.faults],['segment-'+i+'.png',4,4,[]]);
    assert(!images.has(pin));images.set(pin,await bytes(pin));
    let last=view.priorFrame;
    for(const f of [...view.sustained,view.postFrame]){
      assert(f.frame>last);last=f.frame;
      assert(centered(f.pose,p.seat)&&f.camera.aspect===plan.aspect&&!f.transparentDrawFaults?.length);
      const handoff=visualFrameHandoff(rows,f,{target:p.target,priorFrame:view.priorFrame});
      assert(shopWarmFrameReady(handoff,'complete-union')&&!handoff.offscreen.length&&!handoff.notDrawn.length&&
        !handoff.pending.length&&!handoff.missing.length&&p.countable.every(k=>handoff.expected.includes(k)));
    }
    eq(view.sustained[3],view.frame);
    for(const d of [...view.samples,view.before,view.after])checkSample(d,q,p.seat);
  }
  for(const d of v.checks)checkSample(d,q);
  eq(keep.images,v.captured.map(x=>[x.imageName,x.imageSha256]));
  eq(review.acceptedImageDigests,[...images.keys()]);
  const proof=verifyHugeShellActual(rows,plan,v.captured.map(x=>({...x,review:{accepted:true}})),
    {readImage:x=>images.get(x.imageSha256)});
  assert(proof.ok&&!proof.wholeShellCredit&&!proof.uncovered.length);eq(proof.covered,owners);
  eq(hash(proof),hash(review.proof));
  return v.captured.map(x=>({site:a.label,file:x.imageName,sha256:x.imageSha256}));
}

// For offline packaging. No materialization, approval or writer capability.
export async function inspectSeedSortingEvidence({entry,site,artifacts,readArtifact}){
  const role=reviewedSeedSortingFor(entry);
  assert(role&&['A','B'].includes(site.label));
  const read=reader(readArtifact);eq(artifacts.reservation,reservationPin);
  const reservation=await read.json(reservationPin);
  eq(await read.json(artifacts.role),role);
  const bp=await read.json(entry.sourceVersion);
  eq(bp.id,entry.canonicalId);
  const context=await checkSite(entry,role,site.scope,reservation,site,read);
  const visual=await checkExterior(bp,site,context,read,reservation.head,entry);
  const functional=Object.entries(context.r.screenshots).map(([file,sha256])=>({site:site.label,file,sha256}));
  // Keep the rejected cold PNG in the original evidence. Only the image
  // presented for signed direct review changes, after both bindings verify.
  if(entry.canonicalId==='r1:greenhouse:temperate:large:004'){
    const i=functional.findIndex(v=>v.file==='cold-counter.png');
    assert(i>=0&&functional[i].sha256===site.coldCounter);
    functional[i]=await reviewedSunfenColdImage({site,reader:read,bp,rows:mountedRows(bp,context.plot)});
  }else assert(!Object.hasOwn(site,'coldInterior'));
  return {visual,functional,pins:[...read.pins]};
}

export async function verifyReviewedSeedSorting({entry,prefab,sites,artifacts,readArtifact}){
  if(['r1:greenhouse:desert:large:003','r1:greenhouse:enchanted-forest:large:003','r1:greenhouse:mountain:medium:002'].includes(entry?.canonicalId))return verifyFreshSeedSorting({entry,prefab,sites,artifacts,readArtifact});
  const role=reviewedSeedSortingFor(entry);
  assert(role&&artifacts?.sites?.length===2&&sites?.length===2,'Two exact seed-sorter sites required');
  eq(artifacts.sites.map(x=>x.label),['A','B']);
  assert(new Set(sites.map(x=>x.scope.seed)).size===2&&new Set(sites.map(x=>x.scope.site)).size===2);
  const read=reader(readArtifact),b=artifacts.sites[1];
  eq(artifacts.reservation,reservationPin);
  eq(prefab.subject,{canonicalId:entry.canonicalId,sourceVersion:entry.sourceVersion,role:role.occupation,
    placementContractSha256:role.placementContractSha256,prefabDependenciesSha256:entry.prefabDependenciesSha256});
  for(const [key,pin] of Object.entries({structure:b.native,collision:b.native,entrance:b.native,foundationContract:b.native,
    renderBudget:b.visualReview,visual:artifacts.direct,authoredRole:artifacts.role}))eq(prefab.evidence[key].artifactSha256,pin);
  const independent=await read.json(artifacts.independent),direct=await read.json(artifacts.direct);
  eq(independent.schema,'mythwrought.root-seed-sorting-independent.v1');
  eq(direct.schema,'mythwrought.root-seed-sorting-direct.v1');
  for(const review of [independent,direct]){
    eq([review.candidate,review.sourceVersion,review.reservationSha256,review.draft,review.approved],
      [entry.canonicalId,entry.sourceVersion,reservationPin,false,true]);
    assert(typeof review.reviewer==='string'&&review.reviewer.trim()&&Number.isFinite(Date.parse(review.reviewedUtc)));
  }
  eq(independent.sites,artifacts.sites);
  eq(direct.independentReviewSha256,artifacts.independent);
  const images={visual:[],functional:[]};
  for(const [i,{scope,subject,evidence}] of sites.entries()){
    const a=artifacts.sites[i];
    eq(subject,prefab.subject);eq(scope.site,a.site);
    for(const key of ['bearing','road'])eq(evidence[key].artifactSha256,a.pair);
    for(const key of ['gameplay','settingsSave','offlineRecovery'])eq(evidence[key].artifactSha256,a.report);
    const result=await inspectSeedSortingEvidence({entry,site:{...a,scope},artifacts,readArtifact:read.bytes});
    for(const k of Object.keys(images))images[k].push(...result[k]);
  }
  for(const [k,expected] of Object.entries(images)){
    eq(direct[k],expected.map(row=>({...row,accepted:true})));
    eq(new Set(expected.map(x=>x.sha256)).size,expected.length);
  }
  return [...read.pins];
}
