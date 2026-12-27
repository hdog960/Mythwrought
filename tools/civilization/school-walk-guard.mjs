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
