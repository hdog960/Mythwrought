// Live observations only. Stock movement and shop taps stay in the common runner.
import assert from 'node:assert/strict';
import {verifyRegisteredShopCounter} from '../../tools/civilization/reviewed-general-store.mjs';

export async function startSmithTrace(page,site,id){
  return page.evaluateHandle(({site,id})=>{
    const trace=[];
    const timer=setInterval(()=>{
      const w=window.__mythwroughtTest.ordinaryVillageWorkday('blacksmith',site);
      if(!w?.actor)return;
      const {intent,completedCycles:cycle,actor}=w,prior=trace.at(-1),ms=performance.now();
      if(w.id!==id||!prior||prior.intent!==intent||prior.cycle!==cycle||prior.actorId!==actor.id||ms-prior.ms>=500)
        trace.push({ms,workerId:w.id,actorId:actor.id,intent,cycle,position:[...actor.position],grounded:actor.grounded});
    },150);
    return {finish(){clearInterval(timer);return trace;}};
  },{site,id});
}

export async function waitSmith(page,player,r,cycle,{away=false,cold=false,actorId}={}){
  const target=away?r.neutral.point.map((x,i)=>i===1?x:Math.floor(x)):r.counter;
  const started=performance.now(),until=started+110000;
  let inactive,prior;
  while(performance.now()<until){
    const row=await page.evaluate(({site,player,owners})=>{
      const t=window.__mythwroughtTest,a=t.ordinaryVillageAcceptance(site),s=t.snapshot();
      return {p:t.m5ObservedPose(),w:t.ordinaryVillageWorkday('blacksmith',site),available:a.tradeAvailable,
        citizens:a.citizens,lease:t.ordinarySettlementStatus().saveLease,health:player.read(),faults:t.gpuUploadFaults(),
        resident:owners.every(k=>s.chunks.includes(k)&&!s.pending.includes(k))};
    },{site:r.scope.site,player,owners:r.neutral.owners});
    const {p,w,available,citizens,lease,health,faults,resident}=row;
    assert(lease&&!health.incident&&health.health===100&&!faults.length&&p.seed===r.scope.seed&&!p.creative,'Unsafe smith visit');
    assert(citizens.filter(x=>x===r.workerId).length===1&&w?.id===r.workerId&&w.registrationRevision===1&&
      w.placementRevision===1&&w.restored===cold,'Smith identity or restored state changed');
    assert(p.onGround&&Math.floor(p.x)===target[0]&&Math.floor(p.z)===target[2]&&Math.abs(p.feet-target[1])<=.025);
    assert(Number.isSafeInteger(w.completedCycles)&&w.completedCycles>=(prior??0)&&(cold||w.completedCycles<=cycle));
    prior=w.completedCycles;
    const actor=w.actor;
    if(actor){
      actorId??=actor.id;
      assert(actorId&&actor.id===actorId,'Smith replaced');
    }
    if(w.distant||!actor?.grounded||!['idle','active'].includes(actor.state)){
      inactive??=performance.now();
      assert(performance.now()-inactive<15000,'Smith absent or dormant');
    }else{
      inactive=undefined;
      if(w.completedCycles>=cycle&&w.intent==='work-at-anvil'&&available===!away&&(!away||resident)){
        verifyRegisteredShopCounter({...r,counter:target},w,p);
        return {p,w,available,resident};
      }
    }
    await page.waitForTimeout(120);
  }
  assert.fail('Smith did not reach the authored anvil during a real shift');
}
