// #700 Moonwillow only. A correction is additive. This adapter has no writer,
// owner authority or fallback that can approve an earlier incomplete session.
import assert from 'node:assert/strict';
import {checkSettingsContext} from './reviewed-sunglass-seed-sorting.mjs';
import {inspectMoonwillowSeedSorting} from './reviewed-moonwillow-seed-sorting.mjs';
import {verifyBoundAudit,source} from './moonwillow-closed-audit.mjs';
import {inspectMoonwillowForeground} from './moonwillow-foreground.mjs';
import {healthy,qualified,png,sha,seals,head,goPin} from './sunglass-stock-replay.mjs';
import {coldLimit} from './workday-observer.mjs';

const eq=assert.deepStrictEqual;
export const moonwillowCorrectionPin='28fb04654f2808fff0bb74d1d9c935a55345bcf104c907be0da65b42d1b15b12';
const json=b=>JSON.parse(b);
const prefix=label=>'q1463/moonwillow-'+label+'-service/';
const tags=phase=>['restored',...(phase==='save'?['settings-save']:[]),...(phase==='visual'?[]:['context-visible']),'pre-close'];
const checkpoints={A2:'return-to-seed-store',B:'offer-sorted-seed-handoff'};

// Exposed for independent semantic negatives after recomputing outer digests.
export function checkMoonwillowPhase({label,phase,r,o,manifest,audit,prior,load}) {
  const folder='q1472/'+label+'-'+(phase==='visual'?'view':phase)+'/';
  const bytes=n=>load(folder+n), raw=n=>bytes('raw/'+n);
  const ref=source(label,load);
  eq([r.schema,r.head,r.leg,r.phase,r.key,r.manifestSha256,r.rootGoTranscriptionSha256],
    ['lane08.q1472.moonwillow.correction.v1',head,label,phase,'moonwillow-'+label,seals.moonwillow,goPin]);
  for(const k of ['key','label','leg','scope','plot','role','workerId','expected','sourceContractSha256','manifestSha256','pairSha256',
                   'rootGoTranscriptionSha256','ledgerSha256','handoff','browserDependency'])eq(r[k],o[k],k);
  eq([r.originalRefusal,r.origin,r.initialColdSha256,r.trades,r.poolCredit,r.opened,r.visualOnly,r.recoveredVisual],
    [o.failure,o.custody.origin,sha(load(prefix(label)+'cold-recovery.json')),[],false,['about:blank'],phase==='visual',phase==='visual']);
  eq([audit.leg,audit.phase,audit.writerApproval],[label,phase,false]);
  verifyBoundAudit(audit,r,prior?.audit,load);
  assert(!r.failure&&r.copiedSessionIsolation.sourceArchiveReadOnly&&r.openMs<r.retireStart&&r.retireStart<=r.retired&&r.retired<=r.closedMs);
  if(prior)assert(prior.r.closedMs<r.openMs&&prior.r.profile!==r.profile&&prior.r.historyAfter===r.historyBefore);
  assert(r.coldReadyMs>0&&r.coldReadyMs<coldLimit);
  eq(r.bootTiming,[{phase,readyMs:r.coldReadyMs}]);
  eq(r.boots,[{fromServiceWorker:true,offline:true,originStopped:true,htmlSha256:manifest.assets['./']}]);
  eq(r.prestigeQualification,[{phase,...qualified(r.scope,r.expected)}]);
  const cache=r[phase+'Cache'];
  eq([cache.online,cache.controller],[false,r.origin+'/sw-m5.js']);
  const paths=['./','./src/main.mjs','./src/civilization/original-seed-sorting.mjs','./src/civilization/desert-village-workplaces.mjs',
    './src/civilization/workplace-citizen.mjs','./src/civilization/prestige-qualification-ecology.mjs',
    './assets/civilization/ordinary-desert-production/services/'+r.role.sourceVersion+'.json.gz'];
  for(const name of paths){assert.match(cache.entries[name],/^[0-9a-f]{64}$/);eq(cache.entries[name],manifest.assets[name]);}
  const first=r.initialColdHealth;
  assert(first.reads>0&&first.ms>=0&&first.ms<=3000&&first.sample.elapsed>=0&&!first.sample.incident);
  eq([first.phase,first.sample.health,first.sample.customer.seed,first.sample.customer.creative,first.sample.coldHealth,first.sample.lease],
    ['before-cold-counter',100,r.scope.seed,false,'ready',true]);
  const expected=tags(phase);
  eq(r.healthChecks.map(x=>x.tag),[phase+'-ready',...expected]);
  for(const h of r.healthChecks){
    healthy(h.mob);
    assert(h.mob.elapsed===h.elapsed&&h.continuity.samples>0&&!h.continuity.fault&&!h.incident);
    eq([h.phase,h.health,h.coldHealth,h.online,h.qualified,h.lease,h.faults,h.pose.creative,h.pose.seed],
      [phase,100,'ready',false,true,true,[],false,r.scope.seed]);
  }
  eq(r.custodyEvents.map(x=>x.tag),expected);
  let clock=r.openMs;
  for(const t of r.custodyEvents){
    eq([t.role,t.ledger,t.physical,t.state.seed,t.state.trade],[r.workdaySha256,o.ledgerSha256,o.warmOwners,r.scope.seed,false]);
    const a=t.state.actor;
    const end=phase==='visual'&&t.tag==='pre-close';
    eq([a.id,a.registrationRevision,a.placementRevision,a.completedCycles,a.restored,a.intent],
      [o.workerId,1,1,o.handoff.cycle,true,end?'return-to-seed-store':checkpoints[label]]);
    if(end){
      const v=json(raw('visual-only.json'));
      eq(a,v.captured[v.order.at(-1)].captureAfter.worker);
      eq([a.actor.grounded,a.actor.state],[true,'dormant']);
    }else assert(!a.actor);
    assert(clock<t.atMs&&t.atMs<=r.retireStart);clock=t.atMs;
  }
  for(const edge of ['before','after']){
    eq(raw(edge+'-workday.json'),Buffer.from(JSON.stringify(ref.w.closedEnvelope)));
    eq(raw(edge+'-ledger.json'),ref.ledger);
  }
  eq(sha(bytes('runner.mjs')),r.runnerSha256);
  eq(bytes('delta.sha256').toString(),sha(bytes('profile.delta.zst'))+'  profile.delta.zst\n');
  assert.match(bytes('tar.sha256').toString(),/^[0-9a-f]{64}  output\.tar\n$/);
  const files=phase==='save'?['settings.png','confirmation.png']:phase==='cold'?['reopen.png']:[];
  eq(Object.keys(r.screenshots),files);
  for(const f of files)eq(png(raw(f),r.screenshots[f]),{width:1216,height:697});
  if(phase!=='save')eq(r.saveClicks,[]);
  return {phase,profile:r.profile,openedMs:r.openMs,closedMs:r.closedMs,seconds:r.wallSeconds,readyMs:r.coldReadyMs,
    report:sha(raw('report.json')),closedAudit:sha(bytes('audit.json')),delta:sha(bytes('profile.delta.zst')),
    closedTar:bytes('tar.sha256').toString().slice(0,64),closedSequence:audit.closed.role.seq,
    closedWorkday:audit.closed.role.sha256,ledger:audit.closed.ledger.sha256,images:r.screenshots};
}

export function bindMoonwillowClosure(label,load,original){
  const o=json(load(prefix(label)+'report.json')),manifest=json(load(prefix(label)+'private-manifest.json'));
  const phases=[],proofs=[];
  const base='q1472/'+label+'-';
  let prior;
  for(const [key,phase] of [['save','save'],['cold','cold'],['view','visual']]){
    const r=json(load(base+key+'/raw/report.json')),audit=json(load(base+key+'/audit.json'));
    phases.push(checkMoonwillowPhase({label,phase,r,o,manifest,audit,prior,load}));
    proofs.push(r);prior={r,audit};
  }
  const [save,cold,view]=proofs;
  checkSettingsContext(save,cold);
  eq([original.label,original.worker,original.site,original.workday,original.handoff,original.ledger,original.closedSessionCoverage],
    [label,o.workerId,o.scope.site,o.workdaySha256,o.handoff,o.ledgerSha256,false]);
  const failed=base.replace('q1472/','q1472/attempts/')+'view/';
  const refusal=json(load(failed+'raw/report.json'));
  eq([refusal.verified,refusal.leg,refusal.phase,refusal.historyBefore,refusal.workdayReplayed,refusal.saveInvoked],
    [false,label,'visual',cold.historyAfter,false,false]);
  assert.notEqual(refusal.profile,view.profile);
  assert.match(refusal.failure,label==='A2'?/No sustained stock segment 3/:/observer-unavailable/);
  const refused=json(load(failed+(label==='A2'?'audit.json.refused.json':'audit.json')));
  eq(refused.closed.role.sha256===view.workdaySha256,label==='B');
  const fg=inspectMoonwillowForeground({label,load:p=>load('q1472/'+p),loadPrior:p=>load('q1463/'+p)});
  const v=json(load(base+'view/raw/visual-only.json'));
  eq([fg.site,fg.reportSha256,fg.beforeLedger,fg.afterLedger,fg.observedWorkday,fg.approved],
    [o.scope.site,phases[2].report,o.ledgerSha256,phases[2].ledger,phases[2].closedWorkday,false]);
  eq([v.occupancy,v.finalOccupancy.count,v.finalOccupancy.ok,v.finalOccupancy.failures],[v.finalOccupancy,18251,true,[]]);
  return {label,scope:o.scope,worker:o.workerId,cycle:o.handoff.cycle,originalService:view.originalFileSha256,
    archivedServiceWorkday:o.workdaySha256,originalClosedWorkday:view.workdaySha256,ledger:o.ledgerSha256,
    signedPair:o.pairSha256,sourceContract:o.sourceContractSha256,seal:view.manifestSha256,
    profileArchive:view.archiveSha256,closureVerified:true,phases,physical:v.finalOccupancy,
    refusedLaunch:{report:sha(load(failed+'raw/report.json')),reason:refusal.failure.split('\n')[0],
      accepted:false,workdayAfter:refused.closed.role.sha256},
    foreground:{report:fg.reportSha256,visual:fg.visualSha256,plan:fg.planPin,views:fg.views,owners:fg.ownerCount,
      unionCounts:fg.unionCounts,interval:fg.observedInterval,windows:fg.windows,images:fg.images},
    directReviewRequired:true,stationaryInteriorClaim:false};
}

export async function inspectMoonwillowCorrection({indexBytes,readArtifact}){
  eq(sha(indexBytes),moonwillowCorrectionPin,'Expected exact corrective index');
  const index=json(indexBytes),byPath=new Map(),byPin=new Map();
  for(const [path,digest] of Object.entries(index.files)){
    if(!byPin.has(digest)){
      const bytes=await readArtifact(digest);
      assert(bytes instanceof Uint8Array,'Missing artifact '+path);
      const copy=Buffer.from(bytes);eq(sha(copy),digest,'Changed artifact '+path);
      byPin.set(digest,copy);
    }
    byPath.set(path,byPin.get(digest));
  }
  const load=p=>{assert(byPath.has(p),'Unbound path '+p);return byPath.get(p);};
  const original=await inspectMoonwillowSeedSorting({
    entry:json(load('q1463c/writer/moonwillow-held/entry.json')),readArtifact:pin=>byPin.get(pin)
  });
  eq([original.head,original.approved,original.writerHold,original.poolCredit],[head,false,true,false]);
  const sites=['A2','B'].map((label,i)=>bindMoonwillowClosure(label,load,original.observations[i]));
  const profiles=sites.flatMap(s=>s.phases.map(p=>p.profile));
  eq(new Set(profiles).size,6);
  const images=sites.flatMap(s=>[...s.phases.flatMap(p=>Object.values(p.images)),...Object.values(s.foreground.images)]);
  eq([images.length,new Set(images).size],[14,14]);
  return {schema:'lane08.moonwillow.closed-correction.inspection.v1',head,subject:original.subject,index:moonwillowCorrectionPin,
    pathCount:byPath.size,distinctDigests:byPin.size,priorPins:original.pins.length,
    originalHolds:original.holds,sites,correctionVerified:true,writerHold:true,approved:false,
    poolCredit:false,currentOwnershipVerified:false,stationaryInteriorClaim:false};
}
