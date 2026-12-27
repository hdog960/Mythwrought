// Opt-in receiver for signed, single-plot whole-source captures. No authority or visual credit.
// Run preflightWholeSourceRunner before opening a profile. Use its receipt for the
// installed bank comparison and preload each view before starting fresh draw witnesses.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {physicalBodyRegions} from '../../src/world-height.mjs';
import {consecutiveVillageRoadStages,openVillagePlacementStage} from '../../src/civilization/placement-stage.mjs';
import {visualProgressWindow} from '../../tests/helpers/civ-prestige-visual-progress.mjs';
import {preflightInstalledDispatch} from './prestige-installed-dispatch.mjs';

const eq=assert.deepEqual, sha=b=>createHash('sha256').update(b).digest('hex');
const sorted=a=>[...a].sort(), unique=a=>sorted(new Set(a));
function pinned(raw,pin,label){
  assert.match(pin,/^[a-f0-9]{64}$/);
  assert.equal(sha(raw),pin,'Stale '+label);
  return JSON.parse(raw);
}

// The callback evaluates the runner's actual lexical bindings now, not on the first
// installed read. Never infer missing receipt variables from the files under test.
export function bindWholeSourceReceipt(readReceipt,signed,plot){
  const {placementSha256,pavingSha256}=readReceipt();
  for(const pin of [placementSha256,pavingSha256])assert.match(pin,/^[a-f0-9]{64}$/,'Missing receipt digest');
  eq([placementSha256,pavingSha256],[signed.placementSha256,signed.pavingSha256],'Changed receipt');
  return {placementSha256,pavedStageSha256:pavingSha256,plots:[plot]};
}

export function wholeSourceInputs({pins,raw,readReceipt}){
  const owner=pinned(raw.owner,pins.ownerSha256,'owner review');
  const {check,limits}=pinned(raw.candidate,pins.candidateSha256,'candidate');
  const {scope,plot,owners,views,manifestSha256}=check.plan;
  assert(Number.isSafeInteger(pins.queueRevision)&&pins.queueRevision>0);
  for(const k of ['snapshotSha256','archiveSha256','geometrySha256','reservationSha256'])assert.match(pins[k],/^[a-f0-9]{64}$/);
  const receipt=bindWholeSourceReceipt(readReceipt,owner.signed,plot);
  eq([owner.queueRevision,owner.snapshotSha256,owner.archiveSha256,owner.geometrySha256,owner.reservationSha256],
     [pins.queueRevision,pins.snapshotSha256,pins.archiveSha256,pins.geometrySha256,pins.reservationSha256],'Stale reservation');
  assert(owner.queueChecked&&owner.exactSelfOnly&&owner.foreign.geometrySha256===pins.geometrySha256);
  for(const k of ['conflicts','unresolved','hints','existing'])eq(owner.foreign[k],[]);
  eq([scope.site,scope.seed,plot.canonicalId,plot.sourceVersion,plot.origin,plot.turns],
     [owner.site,owner.seed,owner.owner,owner.version,owner.origin,owner.turns]);
  eq([plot.sourceVersion,manifestSha256,check.plan.pairSha256,check.plan.nativeReportSha256],
     [pins.sourceVersion,pins.manifestSha256,owner.pairSha256,owner.nativeSha256]);
  eq(pinned(raw.source,pins.sourceVersion,'source').id,plot.canonicalId);
  pinned(raw.native,owner.nativeSha256,'native');
  eq(sha(JSON.stringify(JSON.parse(raw.contract))),owner.contractSha256);
  const pair=pinned(raw.pair,owner.pairSha256,'pair');
  assert(consecutiveVillageRoadStages(pair.placement,pair.paving,scope));
  eq([sha(pair.placement),sha(pair.paving),openVillagePlacementStage(pair.paving,scope).stage.plots],
     [receipt.placementSha256,receipt.pavedStageSha256,receipt.plots]);
  eq(views.map(v=>v.seat),owner.seats);
  eq(check.plan.sourceVersion,plot.sourceVersion);
  eq([owner.full.snapshotSha256,owner.full.archiveSha256,owner.full.geometrySha256,owner.full.queueRevision],
     [pins.snapshotSha256,pins.archiveSha256,pins.geometrySha256,pins.queueRevision]);
  assert(views.length>=2&&owners.length&&limits.totalOwners<=64&&limits.upperOwners<=24&&limits.residentBytes<=64*1024*1024);
  eq(unique(owners),owners);
  const seats=views.map((v,i)=>{
    const projection=check.seatChecks[i];
    eq([projection.label,projection.seat,projection.target],[v.label,v.seat,v.target]);
    assert(!v.kind);eq(sorted(v.visible),owners);
    const [x,feet,z]=v.seat,body=physicalBodyRegions({x:x+.5,feet,z:z+.5});
    const stock=sorted(projection.projections[0].wanted);
    const allowed=unique([...stock,...owners,...body.map(r=>r.key)]);
    eq(stock,unique(stock));
    assert(stock.length&&stock.length<=25&&allowed.length<=limits.totalOwners&&
      allowed.filter(k=>k.startsWith('sky:')).length<=limits.upperOwners);
    for(const p of projection.projections){
      eq(sorted(p.wanted),stock);eq(p.union,allowed);
      assert(p.selectionFits&&p.staticPacketFits&&!p.rejected.length&&p.staticPacketBytes<=limits.residentBytes);
    }
    return {scope,plot,seat:v.seat,owners,stock,allowed,limits,manifestSha256,pairSha256:owner.pairSha256,receipt};
  });
  return {receipt,seats};
}

export function preflightWholeSourceRunner(input,dispatch){
  const bound=wholeSourceInputs(input);
  eq(dispatch.manifestSha256,input.pins.manifestSha256);
  // Reuse the installed runner's sealed shell, transitive modules and package/executable probe.
  assert(input.pins.runnerDependencies?.[dispatch.runner]===dispatch.runnerSha256&&dispatch.runnerSha256,'Missing pinned runner');
  const checked=preflightInstalledDispatch(dispatch);
  eq(checked.pins,input.pins.runnerDependencies,'Runner dependency pins changed');
  return {...bound,dispatch:checked};
}

// Pass to the stock trackShopPlayer handle via player.evaluate(readWholeSourceTerrain).
// The held camera must already be grounded at its approved seat, with the menu open.
export function readWholeSourceTerrain(player){
  const t=window.__mythwroughtTest;
  if(document.hidden||document.getElementById('help').hidden)throw Error('Paused terrain preload only');
  const {chunks,pending}=t.snapshot(),w=player.read(),flight=t.flightInfo();
  if(!flight.bodyClear)throw Error('Blocked observer');
  return {...w,bodyResident:flight.resident,chunks,pending,mob:t.mobStatus(),faults:t.gpuUploadFaults(),
    lease:t.ordinarySettlementStatus().saveLease,pose:t.m5ObservedPose(),
    qualification:t.prestigeQualificationEcologyStatus(),status:t.wholeSourcePreviewStatus()};
}

// Poll only the paused, grounded observer. The caller supplies the stock snapshot,
// live monitor and qualification. A resident count alone does not prove the set.
export function terrainResident(c,x,preview){
  const {pose,health,mob,qualification:q,status,monitor,chunks,pending,faults}=x;
  const [a,b,d]=c.seat;
  eq(faults,[]);
  assert(health===100&&mob.health===100&&x.elapsed===mob.elapsed&&mob.enabled&&mob.gpuSafe&&!mob.damaged&&!mob.readonly&&
    (!monitor||monitor.samples>0&&!monitor.fault)&&x.lease===true&&!x.incident,'Unhealthy observer');
  assert(pose.onGround&&!pose.creative&&pose.seed===c.scope.seed&&Math.hypot(pose.x-a-.5,pose.z-d-.5)<.025&&Math.abs(pose.feet-b)<.025,'Seat changed');
  eq([q.active,q.naturalBirthAllowed,q.site,q.seed,q.generator,q.placementSha256,q.pavedStageSha256],
    [true,false,c.scope.site,c.scope.seed,c.scope.generator,c.receipt.placementSha256,c.receipt.pavedStageSha256]);
  eq(status.active,preview);assert(!status.failure);
  if(preview){
    eq([status.scope,status.plot,status.sourceOwners,status.manifestSha256,status.pairSha256,status.limits],
      [c.scope,c.plot,c.owners,c.manifestSha256,c.pairSha256,c.limits]);
    if(status.pendingSelection)return false;
    eq(status.allowed,c.allowed);
    assert(status.measured&&status.budgetVerified&&status.stagedBytes===0&&status.sourceVersion===c.plot.sourceVersion);
    assert(status.residentByteLimit===c.limits.residentBytes&&Number.isSafeInteger(status.residentBytes)&&
      status.residentBytes>=0&&Number.isSafeInteger(status.peakBytes)&&status.residentBytes<=status.peakBytes&&
      status.peakBytes<=c.limits.residentBytes,'Invalid preview budget');
    if(status.residentOwners!==c.allowed.length||!status.residentBytes)return false;
  }
  const expected=preview?c.allowed:c.stock;
  return x.bodyResident!==false&&Array.isArray(chunks)&&Array.isArray(pending)&&pending.length===0&&chunks.length===expected.length&&sorted(chunks).every((k,i)=>k===expected[i]);
}

// read() returns a single coherent sample at the authorized seat. begin() opens
// the stock grant only after stock terrain settles. Always revoke in caller finally.
// No preload frames count toward checkWholeSourceFrames or image review.
async function bounded(call,ms,reason){
  let timer;
  try{
    return await Promise.race([new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(reason)),ms);}),call()]);
  }finally{clearTimeout(timer);}
}
export async function preloadWholeSource(c,{read,begin}){
  assert(typeof read==='function'&&typeof begin==='function','Missing preload dependencies');
  const wait=async preview=>{
    const start=performance.now(),window=visualProgressWindow(start),expected=preview?c.allowed:c.stock;
    const deadline=()=>preview?window.deadline:start+16000;
    const reason=preview?'Whole-source residency cutoff':'Stock terrain cutoff';
    while(performance.now()<deadline()){
      const x=await bounded(()=>read(preview),deadline()-performance.now(),reason),now=performance.now();
      if(now>=deadline())break;
      if(terrainResident(c,x,preview))return x;
      const missing=expected.filter(k=>!x.chunks.includes(k)||x.pending.includes(k));
      window.observe({missing,healthy:true,legal:true},now);
      await new Promise(resolve=>setTimeout(resolve,70));
    }
    throw Error(reason);
  };
  const stock=await wait(false);
  await bounded(begin,16000,'Preview request cutoff');
  return {stock,resident:await wait(true),visualAccepted:false};
}
