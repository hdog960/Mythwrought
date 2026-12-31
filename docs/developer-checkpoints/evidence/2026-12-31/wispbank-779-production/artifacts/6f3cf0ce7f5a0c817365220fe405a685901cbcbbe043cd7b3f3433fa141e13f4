import assert from 'node:assert/strict';import{createHash}from'node:crypto';import{measureOwnedCanvas,verifyCapturedCanvasRaster}from'./civ-ledger-owned-canvas-raster-DOT.mjs';import{verifyMaterialActorFrame}from'./civ-material-actor-visibility.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),eq=assert.deepEqual;
/** Separate actor-only actual PNG. Strict shell/exterior remains separately bound and reviewed; no structural or role credit here. */
export async function captureLedgerActorVisible(page,{actorWitness,seat,output,deadlineMs=12000,verifyActorLineOfSight}){
 assert(actorWitness&&Array.isArray(seat)&&seat.length===3&&typeof verifyActorLineOfSight==='function');assert(Number.isSafeInteger(deadlineMs)&&deadlineMs>0&&deadlineMs<=30000);
 const result={schema:'mythwrought.material-actor-only-actual.v1',authority:false,wholeExterior:false,structuralCredit:false,rootDirectReviewPending:true,actorWitness,seat,ready:false,stable:[],samples:[]};
 function checked(v){const f=v.witness,p=f?.pose;assert(p?.onGround===true&&p.creative===false&&Math.abs(p.x-seat[0]-.5)<.025&&Math.abs(p.z-seat[2]-.5)<.025&&Math.abs(p.feet-seat[1])<.025,'Actor camera moved or illegal');assert(v.previewStatus?.active===false&&!v.previewStatus.failure&&Array.isArray(v.faults)&&v.faults.length===0&&v.pack5Pending===0);return verifyMaterialActorFrame(f,v.actorSample,actorWitness);}
 await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());
 try{
  const start=Date.now();let last=-1,stable=[],prior=(await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame()))?.frame??0;
  result.priorFrame=prior;
  while(Date.now()-start<deadlineMs){
   // Aim using the current exact actor; hold pose while collecting fresh frames.
   if(!stable.length)await page.evaluate(({site,occupation,workerId,actorId})=>{const g=window.__mythwroughtTest,w=g.ordinaryLedgerClerk(site,occupation)?.clerk;if(w?.id!==workerId||w.actor?.id!==actorId)throw Error('Exact actor unavailable');const p=w.actor.position;g.aimAtStagedPoint(p[0],p[1]+.84,p[2]);},actorWitness);
   for(const v of await page.evaluate(measureOwnedCanvas,{actorWitness,materialActorBatch:true})){const f=v.witness;if(!f||f.frame<=last)continue;last=f.frame;assert(v.actorSample?.glError===0&&v.actorSample.contextLost===false&&!v.faults?.length,'Actor capture observed graphics fault');try{const a=checked(v);assert(f.frame>prior+8,'Actor frame not fresh');if(stable.length){assert(f.frame===stable.at(-1).actor.frame+1);eq(f.camera,stable.at(-1).actor.camera,'Actor camera changed');}stable.push({actor:a,actual:v.actorSample});result.samples.push({frame:last,ready:true});if(stable.length===4)break;}catch(e){stable=[];result.samples.push({frame:last,ready:false,reason:String(e.message??e)});}}
   if(stable.length===4)break;
  }
  result.stable=stable;assert(stable.length===4,'Actual actor did not remain completely in-frame: '+JSON.stringify(result.samples.slice(-8)));
  const locator=page.locator('#scene'),beforeLocator=await locator.boundingBox(),before=await page.evaluate(measureOwnedCanvas,{actorWitness}),beforeActor=checked(before);assert(beforeActor.frame>=stable.at(-1).actor.frame);eq(beforeActor.camera,stable.at(-1).actor.camera);
  const png=await locator.screenshot({path:output,scale:'css',timeout:10000}),after=await page.evaluate(measureOwnedCanvas,{actorWitness}),afterActor=checked(after),afterLocator=await locator.boundingBox();
  result.imageSha256=sha(png);result.beforeCanvas=before;result.afterCanvas=after;result.beforeActor=beforeActor;result.afterActor=afterActor;result.beforeLocator=beforeLocator;result.afterLocator=afterLocator;result.raster=verifyCapturedCanvasRaster(png,before,after,beforeLocator,afterLocator,before.drawing);assert(afterActor.frame>=beforeActor.frame);eq(beforeActor.camera,afterActor.camera);eq(before.witness.pose,after.witness.pose);
  result.optical=await verifyActorLineOfSight([...stable.map(x=>x.actor),beforeActor,afterActor]);assert(result.optical?.clear===true,'Exact mounted stock actor LOS refused');result.ready=true;return result;
 }catch(e){result.ready=false;result.holdReason=String(e.message??e);return result;}finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness()).catch(()=>{});}
}
