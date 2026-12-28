// Pure installed terrain qualification helpers. No catalog writer, dispatcher or historical evidence imports.
import assert from 'node:assert/strict';
import {visualProgressWindow} from '../../tests/helpers/civ-prestige-visual-progress.mjs';
const eq=assert.deepEqual, sorted=a=>[...a].sort();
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
