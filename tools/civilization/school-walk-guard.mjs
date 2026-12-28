import assert from'node:assert/strict';
import{walkStockStopBatch}from'../../tests/helpers/aetherwilds-stock-walk.mjs';
export async function verifySchoolWalkObserver(player){
 assert(player&&typeof player.evaluate==='function'&&!Array.isArray(player),'exact live observer handle required; obsolete tight-index arrays refused');
 const valid=await player.evaluate(p=>typeof p?.read==='function'&&typeof p?.readiness==='function');
 assert.equal(valid,true,'invalid actual walk observer API');return true;
}
export async function walkSchoolObserved(page,targets,pitch,maxMs,heightAware,player,{walk=walkStockStopBatch,watchdogGraceMs=2000}={}){
 await verifySchoolWalkObserver(player);assert(Number.isFinite(maxMs)&&maxMs>0&&maxMs<=120000);let timeout;
 try{return await Promise.race([walk(page,targets,pitch,maxMs,heightAware,player),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('school actual walk watchdog: stock movement did not resolve')),maxMs+watchdogGraceMs);})]);}
 finally{clearTimeout(timeout);await page.keyboard.up('w').catch(()=>{});}
}

/** Keep the stock per-call ceiling and exact route ordering. A bounded school
 * route is not widened simply because it crosses the 64-stop batch boundary.
 * Every chunk shares one live observer, one global deadline and the last
 * measured grounded endpoint; never teleport or reconstruct a missing stop. */
const stop=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const close=(p,t,heightAware)=>p?.onGround&&!p.creative&&Math.hypot(p.x-t[0],p.z-t[2])<.14&&Math.abs(p.feet-t[1])<(heightAware?.025:.045);
export function verifySchoolRouteChunks(route,chunks){
 assert(Array.isArray(route)&&route.length>=2&&route.length<128&&route.every(stop),'Invalid bounded authenticated school route');
 assert(route.slice(1).every((p,i)=>Math.hypot(p[0]-route[i][0],p[2]-route[i][2])<=1.5&&Math.abs(p[1]-route[i][1])<=1.05),'Discontinuous authenticated school route');
 assert(Array.isArray(chunks)&&chunks.length&&chunks.every(c=>Array.isArray(c)&&c.length>0&&c.length<=64),'Invalid stock route batch');
 assert.deepEqual(chunks.flat(),route.slice(1),'Route stops omitted, substituted or reordered');return true;
}
export async function walkSchoolObservedRoute(page,route,pitch,maxMs,heightAware,player,{walk=walkStockStopBatch,readPose=p=>p.evaluate(()=>window.__mythwroughtTest.m5ObservedPose()),watchdogGraceMs=2000}={}){
 await verifySchoolWalkObserver(player);assert(Number.isFinite(maxMs)&&maxMs>0&&maxMs<=120000);
 const targets=route.slice(1),chunks=[];for(let i=0;i<targets.length;i+=64)chunks.push(targets.slice(i,i+64));verifySchoolRouteChunks(route,chunks);
 const deadline=performance.now()+maxMs,completed=[],batches=[];let previous=route[0];
 for(const [index,chunk]of chunks.entries()){
   const before=await readPose(page);assert(close(before,previous,heightAware),'Actual route boundary no longer grounded at prior stock stop');
   const remaining=deadline-performance.now();assert(remaining>0,'School movement global deadline');const result=await walkSchoolObserved(page,chunk,pitch,remaining,heightAware,player,{walk,watchdogGraceMs});
   assert(Array.isArray(result.completed)&&result.completed.length<=chunk.length);
   for(const [i,hit]of result.completed.entries()){assert.deepEqual(hit.point,chunk[i]);assert(close(hit.reached,hit.point,heightAware),'Unmeasured school stock stop');assert.equal(hit.reached.seed,before.seed);completed.push(hit);}
   batches.push({index,first:chunk[0],last:chunk.at(-1),requested:chunk.length,completed:result.completed.length,before,after:result.completed.at(-1)?.reached??null});
   if(result.blocked||result.completed.length!==chunk.length)return{completed,batches,blocked:result.blocked??{point:chunk[result.completed.length],reason:'incomplete-stock-batch'}};
   previous=chunk.at(-1);
 }
 assert.deepEqual(completed.map(x=>x.point),targets);return{completed,batches};
}