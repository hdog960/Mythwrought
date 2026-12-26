import assert from 'node:assert/strict';
const key=row=>row.anchor.join(',')+'/'+row.symbolicId+'/'+row.rotation+'/'+(row.variant??'');
export function fixtureFrameReady(frame,terrain,{fixtureKey,floorOwner,fixtureKeys=fixtureKey?[fixtureKey]:[],floorOwners=floorOwner?[floorOwner]:[],priorFrame=0}){
 if(!frame||!terrain?.ready||!terrain.legal||!terrain.aimed||!terrain.healthy||!Number.isSafeInteger(frame.frame)||frame.frame<=priorFrame)return false;
 return fixtureKeys.length>0&&floorOwners.length>0&&Array.isArray(frame.pack5Drawn)&&fixtureKeys.every(k=>frame.pack5Drawn.includes(k))&&floorOwners.every(k=>frame.drawn?.includes(k)&&frame.resident?.includes(k)&&!frame.pending?.includes(k));
}
export function fixtureWitnessWindow(requirements,{consecutive=4}={}){
 assert(Number.isInteger(consecutive)&&consecutive>=2);
 let previous=-1,streak=0;
 return {observe(frame,terrain){if(!frame||frame.frame<=previous)return {ready:false,streak,duplicate:true};const priorFrame=previous;previous=frame.frame;streak=fixtureFrameReady(frame,terrain,{...requirements,priorFrame})?streak+1:0;return {ready:streak>=consecutive,streak,duplicate:false};}};
}
export async function captureExactForgeFixture(page,{blueprint,plot,work,target,originalModuleStaticPlacements,physicalRegionAt,visualFrameHandoff,timeoutMs=30000}){
 assert(timeoutMs>0&&timeoutMs<=60000);
 const source=originalModuleStaticPlacements(blueprint,plot.sourceVersion).map(r=>({...r,at:r.at.map((v,i)=>v+plot.origin[i])}));
 const fixture=source.find(r=>r.at.join()===work.anvil.join()&&r.asset==='pack5:088');
 const floorAt=work.anvil.map((v,i)=>i===1?v-1:v),floor=source.find(r=>r.at.join()===floorAt.join()&&r.asset===work.floor.asset);
 assert(fixture&&floor,'Exact authored forge fixture/floor missing');
 const actual=await page.evaluate(({fixture,floor})=>{const t=window.__mythwroughtTest;return {fixture:t.pack5Block(...fixture.at),floor:t.manual14Block(...floor.at)};},{fixture,floor});
 assert.deepEqual(actual.fixture?.anchor,fixture.at);assert.equal(actual.fixture.symbolicId,fixture.asset);assert.equal(actual.fixture.variant??null,fixture.variant??null);
 assert.equal(actual.floor?.asset,floor.asset);assert.equal(actual.floor.variant??null,floor.variant??null);
 const requirements={fixtureKey:key(actual.fixture),floorOwner:physicalRegionAt(...floor.at).key};
 const window=fixtureWitnessWindow(requirements),rows=[floor,fixture],deadline=Date.now()+timeoutMs;
 await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());
 let last=null;
 try {
  while(Date.now()<deadline){
   const frame=await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());const terrain=frame?visualFrameHandoff(rows,frame,{target}):null;const progress=window.observe(frame,terrain);
   last={frame,terrain,progress};if(progress.ready)return {ready:true,requirements,fixture:{at:fixture.at,asset:fixture.asset,variant:fixture.variant},floor:{at:floor.at,asset:floor.asset,variant:floor.variant},...last};
   await page.waitForTimeout(90);
  }
  throw Error('Exact drawn forge fixture/floor not ready: '+JSON.stringify(last));
 }finally {await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}
}

