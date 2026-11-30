import {createStarterCombatPorts} from '../src/age-of-integration/starter-combat-ports.mjs';
import {MobEngine} from '../src/mobs/engine.mjs';
import {serializeRoster,restoreRoster} from '../src/mobs/roster-persistence.mjs';
import {known,resolvePreview,lootTables,mobIds} from '../src/age-of-artifice/lr/loot.mjs';
import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {healthReservationEvidence,healthClearanceEvidence} from '../src/age-of-integration/health-reservation.mjs';
let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]));};
// Controlled key-aware transaction storage, controlled lock and storage, no native browser claim.
const records=new Map(),micro=fn=>Promise.resolve().then(fn);
const indexedDB={open(){const req={};micro(()=>{req.result={close(){},transaction(store,mode){const draft=new Map(records);let pending=0,aborted=false;const tx={durability:'strict',abort(){if(!aborted){aborted=true;micro(()=>tx.onabort());}},objectStore(){const schedule=fn=>{const r={};pending++;micro(()=>{if(aborted)return;r.result=fn();r.onsuccess();if(--pending===0&&!aborted)micro(()=>{if(aborted||pending)return;if(mode==='readwrite'){records.clear();for(const [k,v] of draft)records.set(k,v);}tx.oncomplete();});});return r;};return {get:k=>schedule(()=>draft.get(k)),getAllKeys:(range,count)=>schedule(()=>[...draft.keys()].filter(k=>k>=range.lower&&k<range.upper).sort().slice(0,count)),put(v,k){draft.set(k,v);}};}};return tx;}};req.onsuccess();});return req;}};
const scope=g=>({worldId:'w',profileId:'p',generation:g}),actorId='player';
let event,active='a',i=0,held=false,allWriters=true;
const locks={async request(name,opts,fn){if(held)return fn(null);held=true;try{return await fn({name,mode:'exclusive'});}finally{held=false;}}};
const world={volume:()=> 'clear',grounded:()=>true,residentAt:()=>true,revision:()=>1,lineOfSight:()=>true};
const engine=new MobEngine(world,1),g=engine.spawn('goblin',[1,1,1]),z=engine.spawn('zombie',[2,1,1]),height=engine.get(g).species.body.height,initialHealth=engine.get(g).health;
const legacy=serializeRoster({engine,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[]}});engine.dispose();
const inventory={revision:0,stock:Object.fromEntries(known.map(k=>[k,0])),capacity:Object.fromEntries(known.map(k=>[k,100]))};
const initialState=JSON.stringify({roster:null,inventory,protected:7,health:{healthRevision:'initial'},healthPending:null,adventure:{pendingTrade:null},divinityPending:null});
const ports=createStarterCombatPorts({world,readLegacy:()=>legacy,verifyLegacy:()=>true,readAttack:()=>event,verifyAttack:()=>true,verifyNatural:()=>true,readInventory:s=>JSON.parse(s).inventory,replaceInventory:(s,a,i)=>JSON.stringify({...JSON.parse(s),inventory:i})});
async function open(generation){
 const s=scope(generation);
 const w=await openExclusiveGameplayWorld({locks,indexedDB,ports:{...ports,base:{scope:s,readContext:()=>({...s,actorId,mode:'survival',active:active===generation,writable:true}),canInitialize:()=>true,initialState,validateState:raw=>JSON.parse(raw).protected===7},lease:()=>active===generation,verifyAllWriters:()=>allWriters,lineage:{keyRange:{bound:(lower,upper)=>({lower,upper})},authorize:()=>held&&active===generation},routes:[{source:'fixture:forbidden-roster',plan:(q,raw)=>({claim:'forbidden:'+q.attemptId,state:JSON.stringify({...JSON.parse(raw),roster:legacy}),outcome:'{}'})}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}}});
 return Object.freeze({...w.transactions,close:w.close,isCurrent:w.isCurrent});
}
const a=await open('a');eq(held,true);let busy=false;try{await open('a');}catch{busy=true;}eq(busy,true);eq((await a.activateLineage({expectedRevision:0})).ok,true);eq((await a.initialize()).ok,true);
const adoption={actorId,source:'mob:adopt-legacy-roster',sourceRevision:'legacy',attemptId:'adopt',expectedRevision:0,evidence:''};eq((await a.commit(adoption)).ok,true);
async function state(tx){const r=await tx.read();eq(r.ok,true);return {rev:r.revision,...JSON.parse(r.state)};}
function inspect(s){const x=restoreRoster(s.roster,world);try{return {g:x.engine.get(g),z:x.engine.get(z),next:x.engine.checkpoint().next};}finally{x.engine.dispose();}}
async function attack(tx,generation,source){const s=await state(tx),attemptId='a'+(++i),q={actorId,source,attemptId,sourceRevision:'r'+i,expectedRevision:s.rev,evidence:''};event={...scope(generation),actorId,attemptId,sourceRevision:q.sourceRevision,mode:'survival',playerAlive:true,rosterChecksum:JSON.parse(s.roster).checksum,hitId:'hit'+i,eye:[0,1+height*.58,1],forward:[1,0,0],worldRevision:1};const result=await tx.commit(q);eq(result.ok,true);return {q,result};}
let s=await state(a);eq(inspect(s).g.health,initialHealth);const first=await attack(a,'a','mob:starter-nonlethal-hit');s=await state(a);eq(inspect(s).g.health,initialHealth-8);eq(s.inventory,inventory);
const prior=await a.snapshot();await a.close();eq(held,false);active='b';const b=await open('b');eq((await b.activateLineage({previousGeneration:'a',expectedRevision:prior.revision})).ok,true);eq((await b.commit(first.q)).replayed,true);eq((await b.commit(adoption)).replayed,true);eq(inspect(await state(b)).g.health,initialHealth-8);
while(inspect(await state(b)).g.health>8)await attack(b,'b','mob:starter-nonlethal-hit');
const terminal=await attack(b,'b','mob:starter-lethal-hit');s=await state(b);eq(inspect(s).g,undefined);eq(inspect(s).z.species.id,'zombie');eq(inspect(s).next,2);eq(s.inventory.revision,1);
const expected=resolvePreview(lootTables.find(x=>x.sourceRef==='goblin'),{authority:'isolated-preview',sourceRef:'goblin',claimId:'loot:'+g,seed:'seed-1'},known,mobIds);eq(JSON.parse(terminal.result.receipt.outcome).awards,expected.awards);for(const k of known)eq(s.inventory.stock[k],expected.awards.find(x=>x.itemId===k)?.quantity??0);
const defeated=await b.snapshot();await b.close();eq(held,false);active='c';const c=await open('c');eq((await c.activateLineage({previousGeneration:'b',expectedRevision:defeated.revision})).ok,true);eq((await c.commit(terminal.q)).replayed,true);eq((await c.commit({...adoption,attemptId:'again',expectedRevision:defeated.revision})).reason,'owner-denied');const final=await state(c);eq(final.roster,s.roster);eq(final.inventory,s.inventory);eq(inspect(final).next,2);eq(inspect(final).g,undefined);eq(JSON.parse((await c.snapshot()).raw).receipts,JSON.parse(defeated.raw).receipts);eq(records.get(JSON.stringify(['w','p','a'])),prior.raw);eq(records.get(JSON.stringify(['w','p','b'])),defeated.raw);const forbidden={actorId,source:'fixture:forbidden-roster',sourceRevision:'old',attemptId:'restore',expectedRevision:final.rev,evidence:''};eq((await c.commit(forbidden)).reason,'commit-guard-denied');
const action={actorId,source:'health:event',sourceRevision:'initial',attemptId:'damage',expectedRevision:final.rev+1,evidence:''};
const reserve={...action,source:'health:reserve',attemptId:'reserve',expectedRevision:final.rev,evidence:healthReservationEvidence('damage',action)};
eq((await c.commit(reserve)).ok,true);
const clear={...action,source:'health:clear',attemptId:'clear',evidence:healthClearanceEvidence(action)};
eq((await c.commit({...forbidden,expectedRevision:final.rev+1})).reason,'owner-denied');
eq((await c.commit(clear)).ok,true);
eq((await c.commit(action)).reason,'stale-revision');
allWriters=false;eq((await c.read()).reason,'owner-lease');await c.close();eq(held,false);
console.log('AU2 exclusive actual roster lineage assertions:',n);
