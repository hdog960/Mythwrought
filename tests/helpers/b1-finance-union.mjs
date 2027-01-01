import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {trackShopPlayer} from '../../tools/civilization/shop-survival.mjs';
import {waitColdAuthoritativeHealth} from '../../tools/civilization/cold-authoritative-health.mjs';
import {awaitPlannedStockCameraLayout} from './civ-prestige-planned-camera-layout-DOT.mjs';
import {captureShopWarmExterior} from '../../tools/civilization/b1-capture.mjs';
import {sourceVisualOccupancy} from './civ-prestige-visual-handoff.mjs';
import {exact,physical,validate,identity,checkNative,eq,sha,hash,viewport,canvas} from '../../tools/civilization/b1-plan.mjs';
export async function bindFinance({file,original,scope,plot,native,report,pairBytes,manifestBytes,runner}){
 const c=exact(scope,plot),rows=await physical(c,original);
 const id=identity(c,sha(manifestBytes),sha(pairBytes),report.nativeReportSha256);
 checkNative(c,native,JSON.parse(pairBytes),id.pairSha256);
 const raw=await readFile(file('exterior-plan.json')),plan=JSON.parse(raw);
 eq(sha(raw),process.env.B1_PLAN_SHA256);
 validate(c,plan,id,rows);
 eq(sha(await readFile(file('actual-installed-runner.mjs'))),sha(await readFile(runner)));
 eq(sha(await readFile(file('private-manifest.json'))),id.manifestSha256);
 report.planSha256=sha(raw);report.healthChecks=[];report.visualReviewPending=true;
 let player;
 async function health(phase,seat){
  const r=await player.evaluate(p=>p.readiness());
  report.healthChecks.push({phase,...r});
  eq([r.state,r.measured?.health,r.measured?.authority,r.firstHealth,r.lease,r.customer?.seed,r.customer?.onGround,r.customer?.creative,r.incident,r.readinessFault],['ready',100,'canonical',100,true,scope.seed,true,false,undefined,undefined]);
  if(seat)assert(Math.abs(r.customer.feet-seat[1])<=.025&&Math.hypot(r.customer.x-seat[0]-.5,r.customer.z-seat[2]-.5)<.04);
 }
 async function boot(page,label){
  player=await page.evaluateHandle(trackShopPlayer);
  await waitColdAuthoritativeHealth(page,{seed:scope.seed,player,requireFull:true,timeoutMs:15000});
  await page.waitForFunction(()=>window.__mythwroughtTest.m5ObservedPose().onGround,null,{timeout:15000});
  await health(label+'-boot');
 }
 async function phase(page,label){
  const put=(name,obj)=>writeFile(file(label+'-'+name+'.json'),JSON.stringify(obj)+'\n',{flag:'wx'});
  const old=page.viewportSize();
  try{
   await page.setViewportSize(viewport);
   await awaitPlannedStockCameraLayout(page,{width:canvas.width,height:canvas.height,viewport,renderPreset:'balanced'},{record:x=>put('layout',x)});
   const sample=async tag=>{
    const obs=await page.evaluate(cells=>{
     const t=window.__mythwroughtTest;
     return cells.map(({at,pack})=>{
      if(pack===5){const v=t.pack5Block(...at);return [v?.symbolicId,v?.rotation,v?.variant];}
      if(pack===3){const v=t.pack3Block(...at);return [v?.id,v?.yaw];}
      if(pack===1||pack===4){const v=t.manual14Block(...at);return [v?.numericId,v?.orientation];}
      return [t.block(...at)];
     });
    },rows.map(({at,pack})=>({at,pack})));
    const evidence=occupancy(rows,obs);assert(evidence.ok);
    const data={...id,phase:label,tag,rowsSha256:hash(rows),obs,evidence};
    await put('physical-'+tag,data);return hash(data);
   };
   const before=await sample('before');
   const {receipt,sha256}=await captureShopWarmExterior(page,{plan,rows,owners:plan.owners},{...id,phase:label},{
    file:n=>file(label+'-'+n),writeFile,
    auditSeat:(v,when)=>health(label+'-'+v.label+'-'+when,v.seat)
   });
   eq(receipt.visualUnion.covered,c.owners);
   const after=await sample('after');
   report[label+'Union']={before,after,sha256,coverageMode:'complete-union',reviewPending:true};
  }finally{await page.setViewportSize(old);}
 }
 return {c,boot,health,phase};
}
export function occupancy(rows,obs){
 eq(obs.length,rows.length);
 const actual=rows.map((r,i)=>{
  if(r.pack===5){eq(obs[i],[r.asset,r.yaw,r.choice]);return r.id;}
  if([1,3,4].includes(r.pack))eq(obs[i][1],r.yaw);
  return obs[i][0];
 });
 const a=sourceVisualOccupancy(rows,actual);assert(a.ok&&a.roof>0);return a;
}
