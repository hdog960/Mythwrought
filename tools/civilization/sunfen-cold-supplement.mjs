// Cold image review only. Retained workday, primitive custody, exterior, owner and PNG
// checks run first and stay binding. No new role, save, placement or approval authority.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {checkKnownColdCustody} from '../../tests/helpers/civ-prestige-known-cold-custody.mjs';
import {verifyCapturedCanvasRaster,verifyCaptureWitness} from '../../tests/helpers/civ-owned-canvas-raster.mjs';
import {villagePlacementSiteWorldId} from '../../src/civilization/placement-stage.mjs';
import {saveFingerprint} from '../../src/persistence.mjs';
import {verifyClosed} from './sunfen-closed.mjs';
import {sunfenInterior,witness} from './sunfen-interior.mjs';
import {coldLimit} from './workday-observer.mjs';

const eq=assert.deepStrictEqual,sha=b=>createHash('sha256').update(b).digest('hex'),hash=x=>sha(JSON.stringify(x));
const id='r1:greenhouse:temperate:large:004',version='78c579d5135769dccfa87d8f34c6e3a4ff5c1fef64bf1caae42549846053b22d';
// The only reviewed observer runs. No supplied digest can authorize another scene.
const captures={
 A:{observation:'6c66b3d6267df675950eb5cc4b82e28986bb00b8c7efdb14628cdd451db0bdb2',
 image:'7a5396734ca56fc6b9fffe852e34984e018f7869c9846c1da43ece387f03a7a3',
 runner:'7bc5cd2e45ceac3b91c0e52deb8d5d75a31bfb4f2acab9a76f8461a86d64a6a8'},
 B:{observation:'f15d99fb31d4d9466c3e4c2750c7f5d6bfc2872d20b7a7663149af632e226a30',
 image:'90847e1c1dd145311500febcb710d65c6658b09d21a0de35976ee4bcdc256c3e',
 runner:'9d64b214e538e3f4d3b09a331e93810eb74c8ba624d5bb60d9ebfd3efa9edc8c'}
};
function stableHealth(h){
 eq([h.first,h.min,h.max,h.fault],[100,100,100,null]);
 assert(Number.isSafeInteger(h.count)&&h.count>0);
}
function checkBanks(o,r,rows,raw){
 eq([o.receipt,o.banks,o.road,o.raw,o.ledger,o.acceptance,o.duty],
   [r.warmOwners.receipt,r.warmOwners.banks,r.warmOwners.road,raw,r.ledgerSha256,r.cold.snapshot.acceptance,r.cold.snapshot.duty]);
 eq(o.ids,hash(rows.map(c=>c.id)));
 eq(o.manual,hash(rows.filter(c=>c.manual).map(c=>[c.asset,c.orientation,c.variant??null])));
 eq(o.roof,hash(rows.filter(c=>c.asset.startsWith('pack3:')).map(c=>[c.asset,c.id,c.orientation])));
 const reg=JSON.parse(o.registration),w=r.cold.worker,home=r.nativeWorkers[0].route[0],station=r.nativeWorkers[0].route.at(-1);
 eq(JSON.parse(reg.scope),[villagePlacementSiteWorldId(r.scope),r.scope.generator,r.role.registryGeneration]);
 eq([reg.version,reg.revision,reg.receipts.length],[1,1,1]);
 eq(JSON.parse(reg.state),{id:w.id,occupation:'seed-sorter',home,station,placement:r.placementSha256});
 const [claim]=reg.receipts;
 eq([claim.claim,claim.request.attemptId,claim.request.source,claim.outcome],[w.id,w.id,'civ:citizen:register',reg.state]);
 eq(JSON.parse(claim.request.evidence).digest,r.placementSha256);
}
function checkCapture(x,r,rows,bp,image,raw,q){
 const {worker,prior,threshold,point,target,pre,post,samples}=x;
 const targetAt=r.savedMovement.position.map((v,i)=>i===1?v+1.2:v);
 eq([point,target],[r.handoff.point,targetAt]);
 // The runtime mob handle is per launch. The registered worker, movement, cycle,
 // grounded visitor cell, accepted handoff and source version are persistent.
 assert(/^mob-[a-z0-9]+-\d+$/.test(worker.actor.id));
 eq(worker,{...r.cold.worker,actor:{...r.cold.worker.actor,id:worker.actor.id}});
 eq(worker.actor.position,r.savedMovement.position);
 assert(worker.restored&&worker.actor.grounded&&worker.completedCycles===1);
 const draw=x.label==='A'?{width:660,height:600}:{width:429,height:390};
 const raster=verifyCapturedCanvasRaster(image,pre.measure,post.measure,pre.box,post.box,draw);
 eq(raster,x.raster);eq(raster.image,{width:660,height:600});eq(raster.dpr,1);
 const {preFrame,postFrame}=raster,begin=preFrame-3;
 assert([prior,threshold,begin,postFrame].every(Number.isSafeInteger));
 assert(x.priorLoad<x.preload.f.frame&&x.preload.f.frame<=prior&&threshold>=prior+9&&begin>threshold&&postFrame>preFrame);
 assert(x.started<x.shotStart&&x.shotStart<x.shotEnd&&x.shotEnd<x.closed);
 const before=pre.measure.witness,after=post.measure.witness;
 const dom=sunfenInterior(rows,bp,r.plot,before.camera);
 const load=sunfenInterior(rows,bp,r.plot,x.preload.f.camera);
 const readiness=witness(load,x.preload.f,target,x.priorLoad);
 eq(load.summary,x.preload.summary);eq(readiness,x.preload.h);assert(readiness.strict);
 eq(dom.summary.owners,load.summary.owners);
 eq([dom.summary.wallOwners.length,dom.summary.owners.length],[7,x.label==='A'?7:9]);
 const frameValid=f=>witness(dom,f,target,prior);
 const interval=samples.filter(s=>s.frame.frame>=begin&&s.frame.frame<=postFrame);
 eq(interval.length,postFrame-begin+1);
 eq(interval[3].frame,before);eq(interval.at(-1).frame,after);
 verifyCaptureWitness({before,after,last:interval[3].frame,priorFrame:prior,plannedDrawing:draw,
   countable:dom.summary.owners,seat:point,frameValid});
 let last=0,priorMs=-1;
 for(const s of samples){
  assert(s.ms>priorMs&&Number.isSafeInteger(s.actual)&&s.actual>last);
  priorMs=s.ms;last=s.actual;
  eq([s.actual,s.graphics.renderedFrames],[s.frame.frame,s.frame.frame]);
  eq([s.offline,s.live,s.lease,s.flight,s.faults,s.q,s.raw],[true,true,true,false,[],q,raw]);
  eq([s.mob.enabled,s.mob.readonly,s.mob.damaged,s.mob.gpuSafe,s.mob.health],[true,false,false,true,100]);
  assert(Number.isFinite(s.mob.elapsed)&&s.mob.elapsed>=0);
  eq([s.worker.id,s.worker.completedCycles,s.worker.restored,s.acceptance,s.duty],
    [worker.id,1,true,r.cold.snapshot.acceptance,r.cold.snapshot.duty]);
 }
 for(const [i,s] of interval.entries()){
  const f=s.frame,g=s.graphics;eq(f.frame,begin+i);
  eq(f.camera,before.camera);eq(f.pose,before.pose);eq(s.worker,worker);
  eq([s.resident,s.bodyClear,s.pose.onGround,s.pose.creative,s.pose.seed,s.ground],[true,true,true,false,r.scope.seed,3]);
  eq([s.pose.x,s.pose.z,s.pose.feet],[point[0]+.5,point[2]+.5,f.pose.feet]);
  eq([f.pose.x,f.pose.z,f.pose.onGround,f.pose.creative],[s.pose.x,s.pose.z,true,false]);
  assert(Math.abs(s.pose.feet-point[1])<.025);
  eq(f.camera.eye,[s.pose.x,s.pose.feet+1.55,s.pose.z]);
  eq([g.visible,g.drawn,g.glError,g.contextLost],[true,1,0,false]);
  assert(g.drawCalls>0&&g.gpuBytes>0);
  eq(g.tracked,{id:worker.actor.id,species:worker.id,position:worker.actor.position,grounded:true});
  const h=frameValid(f);
  assert(h.strict&&!h.ineligible.length&&!h.missing.length&&!h.pending.length&&!h.notDrawn.length);
  for(const k of dom.summary.wallOwners)assert(h.expected.includes(k));
 }
 return {first:begin,preFrame,postFrame,through:interval.length,...dom.summary};
}

// Pure replay of the full observations, for independent tests. The intake path
// additionally pins the exact original bytes and observer runs below.
export function checkSunfenColdFrames({x,r,rows,bp,image,auth,closure,manifest}){
 const url=r.custody.origin+'/?alpha-preview',tree=auth.profile.sha256;
 eq([r.source,r.sourceVersion,hash(bp),bp.id],[id,version,version,id]);
 eq([x.schema,x.scope,x.plot,x.origin,x.environment,x.captureComplete],
   ['mythwrought.sunfen.cold-interior.v1',r.scope,r.plot,r.custody.origin,'1',true]);
 eq([x.label,x.report,x.pair,x.manifest,x.visitAudit,x.originalImage,x.workday,x.ledger,x.image],
   [auth.site,auth.pins['report.json'],r.pairSha256,r.manifestSha256,r.visitAuditSha256,r.screenshots['cold-counter.png'],r.workdaySha256,r.ledgerSha256,sha(image)]);
 assert(!Object.values(r.screenshots).includes(x.image));
 eq([x.profileBefore,x.copy,x.originalAfter,x.closure,x.entry],[tree,tree,tree,sha(closure),sha(closure)]);
 eq([x.visualOnly,x.settingsSave,x.handoffInvoked,x.trade,x.workdayReplayed,x.errors,x.storageEvents,x.eventsAtFrameEnd,x.eventsBeforeClose],
   [true,false,false,false,false,[],[],0,0]);
 assert(!x.error&&!x.diagnostic&&x.opened.length&&x.opened.every(u=>u==='about:blank'));
 eq([x.version,x.identity],['156.0.8078.79',r.browserDependency]);
 eq([x.offlineBefore,x.offlineAfter,x.navigation],['ECONNREFUSED','ECONNREFUSED',[{url,method:'GET'}]]);
 eq(x.boot,{fromServiceWorker:true,status:200,url,html:manifest.assets['./']});
 eq(x.copyHistory.slice(0,3),auth.audit.documentHistory.rows);eq(x.copyHistory.length,4);
 const visit=x.copyHistory[3];eq([visit.id,visit.url,visit.core],[4,url,1]);
 assert(visit.visitUs/1000>=x.started&&visit.visitUs/1000<=x.shotStart);
 assert(x.readyMs>0&&x.readyMs<=x.workerMs&&x.workerMs<coldLimit);
 eq([x.cache.online,x.cache.controller,x.assetsChecked],[false,r.custody.origin+'/sw-m5.js',Object.keys(manifest.assets).length]);
 for(const key of ['./','./src/main.mjs','./src/civilization/original-seed-sorting.mjs',
  './src/civilization/desert-village-workplaces.mjs','./src/civilization/workplace-citizen.mjs',
  './src/civilization/prestige-qualification-ecology.mjs','./assets/civilization/ordinary-desert-production/services/'+version+'.json.gz']){
  assert.match(x.cache.entries[key],/^[0-9a-f]{64}$/);eq(x.cache.entries[key],manifest.assets[key]);
 }
 eq(x.expected,[r.placementSha256,r.pavingSha256]);
 const q={active:true,naturalBirthAllowed:false,...r.scope,placementSha256:r.placementSha256,pavedStageSha256:r.pavingSha256};
 eq(x.qualification,q);eq(x.qualificationAfter,q);
 eq([x.startPlayer.health,x.endPlayer.health.health,x.endPlayer.cold],[100,100,'ready']);
 assert(!x.startPlayer.incident&&!x.endPlayer.health.incident);
 stableHealth(x.health);stableHealth(x.preHealth);assert(x.health.count>x.preHealth.count);
 eq(x.before,x.after);checkBanks(x.before,r,rows,closure.toString());
 return checkCapture(x,r,rows,bp,image,closure.toString(),q);
}

export async function reviewedSunfenColdImage({site,reader,rows,bp}){
 const k=site.label,binding=site.coldInterior;
 assert((k==='A'||k==='B')&&binding,'Both Sunfen cold supplements are mandatory');
 const {bytes,json}=reader;
 const [auth,closure,report,manifest,obs,image,runner]=await Promise.all([
  json(binding.auth),bytes(binding.closure),bytes(site.report),json(site.manifest),
  bytes(binding.observation),bytes(binding.image),bytes(binding.runner)]);
 verifyClosed(k,auth,report,closure,{checkKnownColdCustody,saveFingerprint});
 const x=JSON.parse(obs),r=JSON.parse(report);
 eq(site.coldCounter,r.screenshots['cold-counter.png']);eq(sha(await bytes(site.coldCounter)),x.originalImage);
 eq(x.runner,sha(runner));
 checkSunfenColdFrames({x,r,rows,bp,image,auth,closure,manifest});
 eq(binding,{auth:sha(JSON.stringify(auth)+'\n'),closure:sha(closure),...captures[k]});
 eq([sha(obs),sha(image),sha(runner)],[captures[k].observation,captures[k].image,captures[k].runner]);
 return {site:k,file:'cold-interior.png',sha256:binding.image,refusedOriginalSha256:site.coldCounter,
   retainedReportSha256:site.report,observationSha256:binding.observation};
}
