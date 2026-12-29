// Offline only. This verifier covers the fresh foreground session. Role, profile
// archive custody, corrective Save, ownership and review remain separate gates.
import assert from 'node:assert/strict';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../../src/civilization/placement-stage.mjs';
import {seedSortingFor} from '../../src/civilization/original-seed-sorting.mjs';
import {sourceOwnerKeys} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {sourceVisualOccupancy} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {visualProgressWindow} from '../../tests/helpers/civ-prestige-visual-progress.mjs';
import {buildReviewedHearthOverlay} from '../../src/civilization/reviewed-hearth-overlay.mjs';
import {resolveHearthCell} from '../../src/civilization/hearth-materializer.mjs';
import {BLOCK} from '../../src/voxel.mjs';
import {saveFingerprint} from '../../src/persistence.mjs';
import {checkSample,checkNativeWarm,frameProof,png,qualified,sha,hash,head,goPin,seals} from './sunglass-stock-replay.mjs';
import {moonwillowSeedSortingArtifacts} from './reviewed-moonwillow-seed-sorting.mjs';

const eq=assert.deepStrictEqual,seal=seals.moonwillow;
const canonicalId='r1:greenhouse:enchanted-forest:large:003';
const version='0fb5b43a8e64cef4911fefc8a4f4b3666e397c115318db7e13304915f73226ed';
const orders={A2:[0,3,4,1,2],B:[2,1,0]};

function mounted(bp,plot,stage){
  const {staticPlacements}=buildReviewedHearthOverlay(bp,plot.sourceVersion,{});
  eq(staticPlacements,bp.placements);eq(staticPlacements.length,18251);
  const blocks={'live:dirt':BLOCK.DIRT,'live:stone':BLOCK.STONE,'live:wood':BLOCK.WOOD};
  const rows=staticPlacements.map(c=>{
    const {asset,role}=c,at=c.at.map((x,i)=>x+plot.origin[i]);
    if(Object.hasOwn(blocks,asset))return {at,role,asset,manual:false,id:blocks[asset]};
    assert(/^pack[234]:/.test(asset));
    const {numericId:id,orientation,variant}=resolveHearthCell(c);
    return {at,role,asset,manual:asset.startsWith('pack4:'),id,orientation,...(variant!=null?{variant}:{})};
  });
  const ids=rows.map(x=>x.id),source=sourceVisualOccupancy(rows,ids);
  assert(source.ok&&source.count===rows.length&&source.roof>0);
  const raw=stage.staged.pack2[0],cells=JSON.parse(raw).cells;
  const indexed=new Map(cells.map(c=>[c.slice(0,3).join(),c]));eq(indexed.size,cells.length);
  const pack2=rows.filter(x=>x.asset.startsWith('pack2:')).map(x=>{
    const c=indexed.get(x.at.join());assert(c);
    eq([c[3],c[4].id,c[4].rotation],[x.id,x.id,x.orientation]);return c;
  });
  const occupancy={...source,mountedIdsSha256:hash(ids),
    manualSha256:hash(rows.filter(x=>x.manual).map(x=>[x.asset,x.orientation,x.variant??null])),
    pack3Sha256:hash(rows.filter(x=>x.asset.startsWith('pack3:')).map(x=>[x.asset,x.id,x.orientation])),
    pack2Count:pack2.length,pack2Sha256:hash(pack2),savedPack2Sha256:sha(raw),road:stage.road.map(x=>x.state.id)};
  return {rows,occupancy,owners:sourceOwnerKeys(rows)};
}
function context(label,prior){
  assert(Object.hasOwn(orders,label),'Moonwillow leg must be A2 or B');
  const key='moonwillow-'+label,site=moonwillowSeedSortingArtifacts().sites.find(x=>x.label===label);
  const go=JSON.parse(prior('GO.json',goPin)),p=go.reservations.find(x=>x.key===key);
  const {scope,plot}=p;
  eq([go.head,p.leg,p.pairSha256,p.nativeSha256,scope.site,plot.canonicalId,plot.sourceVersion,plot.turns],
    [head,label,site.pair,site.native,site.site,canonicalId,version,0]);
  const old=f=>JSON.parse(prior(key+'/'+f,p.members[f]));
  const pair=old('pair.json'),camera=old('camera.json'),role=old('role.json'),contract=old('contract.json');
  const bp=old('original-source.json');
  eq([bp.id,hash(bp),hash(role),hash(contract),role.placementContractSha256],[canonicalId,version,p.roleSha256,p.placementContractSha256,p.placementContractSha256]);
  eq(role,seedSortingFor(plot));eq(pair.scope,scope);
  assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));
  const stage=openVillagePlacementStage(pair.paving,scope).stage,expected=[sha(pair.placement),sha(pair.paving)];
  eq([stage.plots,stage.road],[[plot],p.nativePavers]);
  const planBytes=prior(key+'-visual/bound-plan.json'),plan=JSON.parse(planBytes);
  eq(plan,{...camera.plan,manifestSha256:seal});
  const m=mounted(bp,plot,stage);
  eq([plan.rowsSha256,plan.owners,plan.views.length,plan.views.map(v=>v.seat),plan.uncovered,plan.ready],
    [hash(m.rows),m.owners,orders[label].length,p.seats,[],true]);
  eq(m.owners.length,label==='A2'?46:50);
  const r=JSON.parse(prior(key+'-service/report.json',site.report));
  eq([r.head,r.scope,r.plot,r.role,r.expected,r.manifestSha256,r.pairSha256,r.nativeReportSha256,r.rootGoTranscriptionSha256],
    [head,scope,plot,role,expected,seal,site.pair,site.native,goPin]);
  eq(r.cold.owners,r.warmOwners);
  const ledger=prior(key+'-service/ledger.json',r.ledgerSha256);
  eq(r.ledgerSha256,r.cold.ledgerSha256);
  return {...m,key,label,site,p,plan,planPin:sha(planBytes),r,scope,plot,role,expected,ledger,q:qualified(scope,expected)};
}

// The two split q1463 runs (including their successful final segments) may never
// satisfy this contract, even if the supplied image names happen to form a union.
export function checkMoonwillowSessionBounds(label,v,r){
  const order=orders[label];
  assert(order&&r?.verified===true&&!Object.hasOwn(r,'failure')&&v?.installed===true&&!Object.hasOwn(v,'failure'),'Failed or incomplete foreground session');
  for(const key of ['priorExterior','crossSessionUnion','viewIndices','parts','priorPostLedger'])
    assert(!Object.hasOwn(v,key)&&!Object.hasOwn(r,key),'Split exterior is not a single session');
  assert(v.supplementOnly===false&&!r.supplementOnly,'Split exterior is not a single session');
  eq([v.verified,v.foregroundLoad,v.profile,v.workdaySha256,v.runnerSha256,v.planPin],
    [true,true,r.profile,r.workdaySha256,r.runnerSha256,r.planPin]);
  eq(v.order,order,'Signed seats must occur exactly once in launch order');
  for(const list of [v.loads,v.captured,v.nativePrewarm]){
    assert(Array.isArray(list)&&list.length===order.length&&order.every(i=>list[i]),'Every exact foreground seat required');
  }
  eq([r.phase,r.visualOnly,r.saveInvoked,r.workdayReplayed,r.trades,r.workdayEvents,r.errors,r.poolCredit],
    ['visual',true,false,false,[],[],[],false]);
  eq([r.beforeOrigin,r.afterOrigin,r.afterClosure],Array(3).fill('ECONNREFUSED'));
  eq(r.custodyEvents.map(e=>e.tag),['restored','pre-close'],'Before and after same-session custody required');
  const [before,after]=r.custodyEvents;
  assert(typeof r.profile==='string'&&r.profile.length>0&&r.openMs<before.atMs&&before.atMs<=v.start?.wallMs&&v.start.wallMs<v.end?.wallMs&&
    v.end.wallMs<=after.atMs&&after.atMs<=r.retireStart&&r.retireStart<=r.retired&&r.retired<=r.closedMs,
    'Visual evidence must be enclosed by one closed session');
  for(const check of [before,after]){
    eq([check.role,check.ledger],[r.workdaySha256,r.ledgerSha256]);eq(check.physical,before.physical);
  }
  assert(v.occupancy?.ok&&v.finalOccupancy?.ok,'Closing source occupancy required');
  eq(v.occupancy,v.finalOccupancy);
  const checks=[{tag:'start',...v.start}];
  let point=v.start.wallMs;
  for(const i of order){
    const d=v.captured[i],load=v.loads[i];
    eq([d.sustained.length,d.samples.length,load.mode,load.credit],[4,4,'active-foreground',false]);
    const sequence=[load.loadFrame,...d.sustained].map(x=>x.frame);
    assert(sequence[0]>d.priorFrame+8&&sequence.every((n,j)=>Number.isSafeInteger(n)&&(!j||n>sequence[j-1])),
      'The warm-up frame and four subsequent frames must be distinct');
    assert(d.preFrame.frame>=sequence[4]&&d.postFrame.frame>d.preFrame.frame,'An actual screenshot bracket is required');
    assert([load.loadSample,...d.samples,d.before,d.after].every(x=>x.health.health===100&&x.mob.health===100&&
      x.visible&&x.online===false&&x.lease&&x.menuClosed&&x.faults.length===0),'Foreground health or lease failure');
    assert(load.budgetMs===18000&&load.throughFrameMs<=18000,'Strict 18-second capture cutoff');
    eq([d.imageName,v.loads[i].index,v.nativePrewarm[i].index],['segment-'+i+'.png',i,i]);
    assert(point<=d.captureBefore.atMs&&d.captureBefore.atMs<=d.before.wallMs&&d.before.wallMs<d.after.wallMs&&
      d.after.wallMs<=d.captureAfter.atMs&&d.captureAfter.atMs<=v.end.wallMs,'Screenshot not bracketed by its own worker observations');
    point=d.captureAfter.atMs;
    for(const mark of [d.captureBefore,d.captureAfter]){
      const w=mark.worker;
      eq([w.id,w.registrationRevision,w.placementRevision,w.restored,w.completedCycles,mark.handoff,mark.trade,mark.online,sha(mark.workday)],
        [r.workerId,1,1,true,r.handoff.cycle,r.handoff,false,false,r.workdaySha256]);
    }
    checks.push({tag:'before-image-'+i,...d.before},{tag:'after-image-'+i,...d.after});
  }
  checks.push({tag:'end',...v.end});eq(v.checks,checks,'Checker samples must belong to this view sequence');
}

function timing(load,witnesses){
  const {transitionMs,elapsedMs,throughFrameMs,budgetMs,observations}=load;
  assert(transitionMs>0&&transitionMs<elapsedMs&&elapsedMs<throughFrameMs&&throughFrameMs<=budgetMs);
  const timer=visualProgressWindow(0),base=timer.deadline;
  // The subtraction of two large clock values need not reproduce an
  // integer exactly. Credit stops at the fixed 18,000 ms absolute cutoff.
  eq(base,18000);eq(budgetMs,base,'Stock active cutoff');
  assert(Number.isFinite(load.measuredDeadlineMs)&&throughFrameMs<=Math.min(base,load.measuredDeadlineMs));
  assert(Array.isArray(observations)&&observations.length>=witnesses.length);
  let previous=transitionMs,frame=load.priorFrame+8;
  for(const event of observations){
    assert(event.elapsedMs>=previous&&event.elapsedMs<=throughFrameMs&&event.witness.frame>frame);frame=event.witness.frame;
    previous=event.elapsedMs;timer.observe(event.witness,event.elapsedMs);
  }
  const initial=observations.find(e=>e.witness.frame===load.loadFrame.frame);
  assert(initial&&initial.elapsedMs<=elapsedMs);
  eq(initial.witness,witnesses[0]);
  eq(observations.slice(-4).map(x=>x.witness),witnesses.slice(1),'Strict sustained observations must be last');
}

function verifyFrames(c,v,raw,workday){
  const {key,scope,plot,owners,plan,p,q,occupancy,expected}=c;
  eq([v.schema,v.head,v.queueRevision,v.ownerPin,v.serviceSha256,v.imageReviewPending,v.browserViewport],
    ['mythwrought.lane08.greenhouse-segment-capture.v1',head,1463,goPin,c.site.report,true,{width:1308,height:601}]);
  eq(v.preflightManifestSha256,'1068e2e76ad55c17198d495c4301bc76bfc8c52950d921e2910bf11cdb0a14c6');
  eq(v.ownerBasis,{transcriptionSha256:goPin,recordSha256:hash(p),reviewedBy:'Root',reported:{selfOnly:true,foreign:0},localSnapshotChecked:false});
  eq([v.site,v.scope,v.plot,v.owners,v.sourceSha256,v.placementSha256,v.pavingSha256,v.pairSha256,v.nativeSha256],
    [key,scope,plot,owners,version,...expected,p.pairSha256,p.nativeSha256]);
  eq([v.occupancy,v.finalOccupancy,v.qualification,v.rowsSha256,v.planHash,v.cameraFileSha256,v.manifestSha256,v.canvas],
    [occupancy,occupancy,q,hash(c.rows),hash(plan),p.cameraSha256,seal,plan.viewport]);
  eq([v.visualOnly,v.stockFramesAltered,v.coverageMode,v.wholeShellCredit,v.priorRoleReplayed,v.saveInvoked,v.tradeInvoked,v.admitted,v.poolCredit],
    [true,false,'complete-union',false,false,false,false,false,false]);
  eq(v.visualUnion,{coverageMode:'complete-union',owners,covered:owners,uncovered:[],reviewPending:true,wholeShellCredit:false});
  const images={},windows=[],union=Array.from({length:6},()=>new Set());
  let last;
  const sample=(s,seat,f)=>{
    checkSample(s,q,seat);
    eq([s.online,s.css,s.raster[0]/s.raster[1]],[false,[960,540],plan.aspect]);
    if(last)assert(s.frame>=last.frame&&s.wallMs>=last.wallMs&&s.clock>last.clock&&s.monitor.samples>last.monitor.samples,
      'Foreground measurements must be from the same advancing page');
    if(f)eq([s.frame,s.pose.x,s.pose.feet,s.pose.z],[f.frame,f.pose.x,f.pose.feet,f.pose.z]);
    last=s;
  };
  sample(v.start);
  for(const i of v.order){
    const view=plan.views[i],warm=v.nativePrewarm[i],load=v.loads[i],shot=v.captured[i];
    const {seat,target}=view,{priorFrame:prior,loadFrame}=load;
    checkNativeWarm(c,view,warm,load,i,shot.priorFrame,workday);
    eq([load.mode,load.credit,load.loadPrior],['active-foreground',false,prior]);
    assert(Number.isSafeInteger(load.nativeThrough)&&warm.prior>=last.frame&&warm.last.frame.frame<=load.nativeThrough&&
      load.nativeThrough<=prior&&Number.isSafeInteger(loadFrame.frame)&&loadFrame.frame>prior+8);
    frameProof(c,plan,view,warm.last.frame,warm.prior);
    const preload=frameProof(c,plan,view,loadFrame,prior);
    eq(preload.witness,load.loadWitness);sample(load.loadSample,seat,loadFrame);
    const witnesses=[preload.witness];
    eq([shot.label,shot.kind,shot.seat,shot.target,shot.faults,shot.sustained.length,shot.samples.length],[view.label,view.kind,seat,target,[],4,4]);
    eq(shot.frame,shot.sustained.at(-1));
    let previous=loadFrame.frame;
    for(const [j,f] of [...shot.sustained,shot.preFrame,shot.postFrame].entries()){
      assert(Number.isSafeInteger(f.frame)&&(j===4?f.frame>=previous:f.frame>previous),'Distinct fresh frames and screenshot bracket required');
      previous=f.frame;
      const proof=frameProof(c,plan,view,f,prior);
      if(j<4){sample(shot.samples[j],seat,f);witnesses.push(proof.witness)}
      if(j===3)eq(proof.witness,shot.witness);
      if(j===4){
        eq(proof,shot.pre);sample(shot.before,seat);
        assert(shot.before.frame<=f.frame);
      }
      if(j===5){
        eq(proof,shot.post);sample(shot.after,seat);
        assert(shot.after.frame>=f.frame);
      }
      for(const id of proof.witness.expected)union[j].add(id);
    }
    timing(load,witnesses);
    const file='segment-'+i+'.png';
    eq(png(raw(file,shot.imageSha256),shot.imageSha256),plan.viewport);
    eq([shot.width,shot.height],[plan.viewport.width,plan.viewport.height]);images[file]=shot.imageSha256;
    windows.push({index:i,throughFrameMs:load.throughFrameMs,budgetMs:load.budgetMs,priorFrame:prior,preload:loadFrame.frame,
      sustained:shot.sustained.map(f=>f.frame),pre:shot.preFrame.frame,post:shot.postFrame.frame});
  }
  sample(v.end);
  for(const ids of union)eq([...ids].sort(),owners);
  eq(new Set(Object.values(images)).size,plan.views.length);
  return {images,views:plan.views.length,unionCounts:union.map(s=>s.size),ownerCount:owners.length,windows};
}

const reportPins={
  A2:'81c0a87abdbd85a74dd8fc8b9f3337af9ab0a07ce9bf3f6c3d6d09cbdc967964',
  B:'5b35a35b5f522c02ffcfff2971677b770704063e3845b00dc01dd51884e2cea1'
};
const closure={
 A2:'217cbfce2231133a0d83c4a9cd8b9fab3d9c0089e030dd79bae575cc4685965e',
 B:'e41497ae69704a552a913f015e9770a542dd4f19e3960f000546b4e9d46a4278'
};
const original='663aeb60db1f3bfdbf9d5aadc56aa65496f509c36efd001956556cbea2a2bfe9';
const planPins={A2:'8a132bed57afbe7e9bd9c758f6a659763fdc509d4136cf97bce849f3ed753661',B:'5b64363065e69109c9ad0ccdc9095b291909ae74ec8bef54e0a021344a221b0b'};

function readBytes(pins,load,prefix){
  return (file,digest)=>{
    const path=prefix+'/'+file,b=load(file);
    assert(b!=null,'Missing '+path);
    const bytes=Buffer.from(b),pin=sha(bytes);
    if(digest!==undefined)eq(pin,digest,'Changed '+path);
    if(Object.hasOwn(pins,path))eq(pin,pins[path],'Changed during replay '+path);
    pins[path]=pin;
    return bytes;
  };
}

export function inspectMoonwillowForegroundSource({label,loadPrior}){
  const c=context(label,readBytes({},loadPrior,'q1463'));
  eq(c.planPin,planPins[label]);
  return {label,site:c.scope.site,planPin:c.planPin,counts:{views:c.plan.views.length,owners:c.owners.length,
    cells:c.occupancy.count,roof:c.occupancy.roof},approved:false};
}

export function inspectMoonwillowForeground({label,load,loadPrior}){
  const pins={},prior=readBytes(pins,loadPrior,'q1463'),fresh=readBytes(pins,load,'q1472');
  assert(Object.hasOwn(orders,label),'Unexpected Moonwillow leg');
  const dir=label+'-view/',raw=(file,digest)=>fresh(dir+'raw/'+file,digest);
  const report=raw('report.json',reportPins[label]),r=JSON.parse(report),vis=raw('visual-only.json',r.visualSha256),v=JSON.parse(vis);
  checkMoonwillowSessionBounds(label,v,r);
  const c=context(label,prior);
  eq(c.planPin,planPins[label]);
  const {key,scope,plot,expected,role,site}=c;
  eq([r.schema,r.head,r.key,r.leg,r.label,r.role,r.workerId,r.sourceContractSha256,r.scope,r.plot,r.expected],
    ['lane08.q1472.moonwillow.correction.v1',head,key,label,'moonwillow',role,c.r.workerId,role.placementContractSha256,scope,plot,expected]);
  eq([r.pairSha256,r.originalFileSha256,r.manifestSha256,r.handoff,r.initialWorkdaySha256,r.rootGoTranscriptionSha256],
    [site.pair,site.report,seal,c.r.handoff,c.r.workdaySha256,goPin]);
  eq(r.runnerSha256,'f9508223b265634a0d126639c1e90b60635b395feee772cc2ad053090ae106ec');
  eq([r.visualSha256,r.runnerSha256,r.closedAuditSha256,r.workdaySha256,r.ledgerSha256],
    [sha(vis),sha(fresh(dir+'runner.mjs')),original,closure[label],sha(c.ledger)]);
  const audit=JSON.parse(fresh('audit/original.json',original)).sites[key];
  eq([r.archiveSha256,r.tarSha256,audit.closedSha256],[audit.archiveSha256,audit.tarSha256,closure[label]]);
  const day=JSON.stringify(audit.closedEnvelope),opened=JSON.parse(audit.closedEnvelope.payload);
  eq(saveFingerprint(audit.closedEnvelope.payload),audit.closedEnvelope.checksum);
  eq(opened,{version:1,id:r.workerId,placement:expected[0],movement:r.savedMovement,handoff:r.handoff});
  for(const [i,phase] of ['before','after'].entries()){
    eq(raw(phase+'-ledger.json',r.ledgerSha256),c.ledger);
    eq(raw(phase+'-workday.json',r.workdaySha256).toString(),day);
    const event=r.custodyEvents[i];eq(event.physical,c.r.warmOwners);
    eq([event.state.seed,event.state.trade],[scope.seed,false]);
  }
  eq([r.planPin,r.opened,r.saveClicks,r.prestigeQualification],[c.planPin,['about:blank'],[],[{phase:'visual',...c.q}]]);
  const measured=verifyFrames(c,v,raw,day);
  eq([v.sameSessionUnion,r.unionCounts],[{ownerCount:measured.ownerCount,unionCounts:measured.unionCounts,
    reviewPending:true,wholeShellCredit:false},measured.unionCounts]);
  eq(r.captured,c.plan.views.map((_,i)=>['segment-'+i+'.png',measured.images['segment-'+i+'.png']]));
  return {label,site:scope.site,...measured,planPin:c.planPin,visualSha256:sha(vis),reportSha256:sha(report),pins,
    beforeLedger:r.ledgerSha256,afterLedger:r.ledgerSha256,observedWorkday:r.workdaySha256,
    observedInterval:[v.start.wallMs,v.end.wallMs],workerSamples:v.order.map(i=>{
      const pair=[v.captured[i].captureBefore,v.captured[i].captureAfter];
      return {index:i,observations:pair.map(({atMs,worker})=>({atMs,worker}))};
    }),
    directImageReview:'pending Root',wholeShellCredit:false,closureVerified:false,approved:false};
}
