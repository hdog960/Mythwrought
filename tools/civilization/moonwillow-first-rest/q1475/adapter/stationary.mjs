// A single, additional Moonwillow A2 observation. This adapter cannot sign,
// publish, promote original refusals or substitute a new functional record.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read} from 'node:fs';
import {join} from 'node:path';
import {verifyBoundAudit} from '../audit/portable.mjs';
import {verifyInterior} from '../interior.mjs';
import {coldLimit} from '../../../workday-observer.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),eq=assert.deepStrictEqual;
const json=bytes=>JSON.parse(bytes);
export const indexPin='2fb4d8dda9ed61a810c350d04577cde8a410099fe6bc27bd5d992844a97f36b6';
export function inspectStationary({priorBytes,indexBytes,load,nativeDir}){
  eq(sha(indexBytes),indexPin);
  eq(sha(priorBytes),'d6911cddc4a41aafdd3e4c311a868dfebd9bfe73943bf74a5e05b41276e90147');
  const index=json(indexBytes),prior=json(priorBytes),byPath=new Map();
  for(const [path,digest] of Object.entries(index.files)){
    const b=Buffer.from(load(path));eq(sha(b),digest,path);byPath.set(path,b);
  }
  const pinned=p=>{assert(byPath.has(p),p);return byPath.get(p)};
  for(const name of ['original-source','pair','role','contract'])
    eq((typeof nativeDir==="function"?nativeDir(name+'.json'):read(join(nativeDir,name+'.json'))),pinned('q1463/moonwillow-A2/'+name+'.json'));
  const raw=p=>pinned('q1475/live/raw/'+p);
  const r=json(raw('report.json')),a=json(pinned('q1475/live/audit.json')),x=json(raw('cold-interior.json'));
  const preflight=json(pinned('q1475/route/preflight.json'));
  const first=prior.sites[0];
  eq([first.label,first.closureVerified,first.stationaryInteriorClaim,prior.correctionVerified,prior.writerHold,prior.approved],
     ['A2',true,false,true,true,false]);
  eq([r.originalFileSha256,r.workerId,r.scope,r.sourceContractSha256,r.manifestSha256,r.pairSha256,r.archiveSha256,
      r.workdaySha256,r.ledgerSha256,r.priorVisualSha256,r.head],
     [first.originalService,first.worker,first.scope,first.sourceContract,first.seal,first.signedPair,first.profileArchive,
      first.originalClosedWorkday,first.ledger,first.foreground.visual,prior.head]);
  verifyBoundAudit(a,r,pinned);
  const manifest=json(pinned('q1463/moonwillow-A2-service/private-manifest.json'));
  eq([r.runnerSha256,r.interiorRunnerSha256,r.preflightSha256],
    ['q1475/live/runner.mjs','q1475/interior.mjs','q1475/route/preflight.json'].map(p=>sha(pinned(p))));
  eq([r.recoveredVisual,r.visualOnly,r.opened,r.copiedSessionIsolation.sourceArchiveReadOnly],
     [true,true,['about:blank'],true]);
  assert(!r.failure&&!prior.sites.some(s=>s.phases.some(p=>p.profile===r.profile)));
  eq([r.interiorVisitor,x.target,r.savedMovement,r.workdaySha256],[preflight.planned.seat,preflight.planned.target,preflight.savedMovement,preflight.closedWorkdaySha256]);
  eq([r.custodyEvents.map(e=>e.tag),r.verified],[['restored','stationary-image','pre-close'],true]);
  for(const edge of ['before','after']){
    eq(raw(edge+'-workday.json'),Buffer.from(JSON.stringify(a.original.role.envelope)));
    eq(raw(edge+'-ledger.json'),pinned('q1463/moonwillow-A2-service/ledger.json'));
  }
  const image=raw('cold-counter.png'),viewport=raw('cold-counter-viewport.png');
  const summary=verifyInterior({nativeDir,r,raw:raw('cold-interior.json'),image,viewport});
  eq(summary.owners,preflight.poses[0].uncropped.owners);
  eq(summary.roomOwners,preflight.poses[0].room.owners);
  eq([summary.stationary,summary.occupancy.ok,summary.occupancy.count,summary.occupancy.road],
     [true,true,18251,first.physical.road]);
  checkRuntime(r,x,summary,manifest);
  return {schema:'lane08.moonwillow.A2.first-rest.supplement.v1',parentInspection:sha(priorBytes),index:indexPin,
    head:r.head,subject:prior.subject,scope:first.scope,nativePair:first.signedPair,
    originalService:first.originalService,originalClosedProfile:r.archiveSha256,worker:first.worker,cycle:1,
    intent:summary.worker.intent,position:summary.worker.actor.position,visitor:x.point,
    seconds:r.wallSeconds,offlineReadyMs:r.coldReadyMs,HP:100,stoppedOrigin:r.afterClosure,
    routeFrames:summary.routeFrames,firstRestFrame:summary.firstRestFrame,bracket:[summary.first,summary.preFrame,summary.postFrame],
    observedFrames:summary.through,owners:summary.owners,room:summary.arrival,occupancy:summary.occupancy,
    report:sha(raw('report.json')),interior:sha(raw('cold-interior.json')),canvas:sha(image),viewport:sha(viewport),
    workdayThroughClosure:a.closed.role.sha256,closedSequence:a.closed.role.seq,ledger:a.closed.ledger.sha256,
    closedAudit:sha(pinned('q1475/live/audit.json')),profileDelta:sha(pinned('q1475/live/profile.delta.zst')),
    unchangedOriginal:true,stationaryAtFirstStorageRest:true,stationaryAtInitialCheckpoint:false,
    originalHoldsRetained:true,rootImageReviewRequired:true,currentOwnershipVerified:false,approved:false,writerHold:true,poolCredit:false};
}

export function checkRuntime(r,x,summary,m){
  const phase='interior',q={active:true,naturalBirthAllowed:false,...r.scope,placementSha256:r.expected[0],pavedStageSha256:r.expected[1]};
  eq([x.qualification,x.qualificationAfter,r.prestigeQualification],[q,q,[{phase,...q}]]);
  eq([r.verified,r.saveInvoked,r.saveClicks,r.workdayReplayed,r.workdayEvents,r.trades,r.errors,r.poolCredit],
     [true,false,[],false,[],[],[],false]);
  eq([r.beforeOrigin,r.afterOrigin,r.afterClosure],Array(3).fill('ECONNREFUSED'));
  eq(r.boots,[{fromServiceWorker:true,offline:true,originStopped:true,htmlSha256:m.assets['./']}]);
  eq(r.bootTiming,[{phase,readyMs:r.coldReadyMs}]);assert(r.coldReadyMs>0&&r.coldReadyMs<coldLimit);
  const cache=r.interiorCache;
  eq([cache.online,cache.controller],[false,r.origin+'/sw-m5.js']);
  for(const k of ['./','./src/main.mjs','./src/civilization/original-seed-sorting.mjs','./src/civilization/desert-village-workplaces.mjs',
                 './src/civilization/workplace-citizen.mjs','./src/civilization/prestige-qualification-ecology.mjs',
                 './assets/civilization/ordinary-desert-production/services/'+r.role.sourceVersion+'.json.gz']){
    assert.match(cache.entries[k],/^[0-9a-f]{64}$/);eq(cache.entries[k],m.assets[k]);
  }
  const boot=r.initialColdHealth;
  assert(boot.ms>=0&&boot.ms<=3000&&boot.reads>0&&!boot.sample.incident);
  eq([boot.phase,boot.sample.health,boot.sample.coldHealth,boot.sample.customer.seed,boot.sample.lease],
    ['before-cold-counter',100,'ready',22403,true]);
  eq(r.healthChecks.map(h=>h.tag),['interior-ready','restored','image-cold-counter.png','stationary-image','departed','pre-close']);
  for(const h of r.healthChecks){
    eq([h.phase,h.health,h.coldHealth,h.mob.health,h.mob.readonly,h.mob.damaged,h.mob.gpuSafe,h.mob.enabled,
        h.pose.seed,h.pose.creative,h.online,h.qualified,h.lease,h.faults],[phase,100,'ready',100,false,false,true,true,22403,false,false,true,true,[]]);
    assert(h.continuity.samples>0&&!h.continuity.fault&&!h.incident&&h.elapsed===h.mob.elapsed&&h.elapsed>=0);
  }
  const [a,b,c]=r.custodyEvents,w=summary.worker;
  assert(r.openMs<a.atMs&&a.atMs<=x.started&&x.started<x.shotStart&&x.shotEnd<b.atMs&&b.atMs<c.atMs&&
    c.atMs<=r.retireStart&&r.retireStart<=r.retired&&r.retired<=r.closedMs);
  eq([a.tag,a.state.actor.intent,a.state.actor.restored,b.tag,b.state.actor,c.tag],
     ['restored','return-to-seed-store',true,'stationary-image',w,'pre-close']);
  eq(r.capture,{file:'cold-interior.json',sha256:r.coldInterior.sha256,image:'cold-counter.png',imageSha256:x.image,worker:w});
  eq([w.actor.state,w.intent,w.restored,w.actor.grounded,w.completedCycles],['idle','sort-seeds',true,true,1]);
  assert(summary.through>=5&&summary.firstRestFrame<=summary.first&&summary.preFrame===summary.first+3&&summary.postFrame>summary.preFrame);
  assert(x.route[0].at>x.started&&x.route.at(-1).at<b.atMs&&x.route.at(-1).at>=x.shotEnd);
  eq(x.route[0].worker.intent,'return-to-seed-store');
  const departure=r.departureObserver;
  eq(r.departure,[286772,17,8024]);eq([departure.pose.x,departure.pose.z,departure.pose.onGround,departure.pose.creative],[286772.5,8024.5,true,false]);
  assert(Math.abs(departure.pose.feet-17)<.021&&departure.atMs>=b.atMs&&departure.frame>summary.postFrame);
  assert(r.departureSamples.length>0&&r.departureSamples.length<=9);
  for(const d of r.departureSamples){
    eq([d.ok,d.health,d.worker.id,d.worker.completedCycles,d.worker.actor.position],[true,100,w.id,1,w.actor.position]);
    assert(d.atMs>=departure.atMs&&d.atMs<=c.atMs);
  }
  eq(c.state.actor,{...w,actor:{...w.actor,state:'dormant'}});
  eq(r.departureSamples.at(-1).worker,c.state.actor);
}
