import {createStarterCombatPorts} from '../src/age-of-integration/starter-combat-ports.mjs';
import {MobEngine} from '../src/mobs/engine.mjs';
import {serializeRoster,restoreRoster} from '../src/mobs/roster-persistence.mjs';
import {known,resolvePreview,lootTables,mobIds} from '../src/age-of-artifice/lr/loot.mjs';
import {openGameplayTransactions} from '../src/age-of-integration/gameplay-transactions.mjs';
let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]));};
// Controlled key-aware transaction storage, no Web Locks or native browser claim.
const records=new Map(),micro=fn=>Promise.resolve().then(fn);
const indexedDB={open(){const req={};micro(()=>{req.result={close(){},transaction(store,mode){const draft=new Map(records);let pending=0,aborted=false;const tx={durability:'strict',abort(){if(!aborted){aborted=true;micro(()=>tx.onabort());}},objectStore(){const schedule=fn=>{const r={};pending++;micro(()=>{if(aborted)return;r.result=fn();r.onsuccess();if(--pending===0&&!aborted)micro(()=>{if(aborted||pending)return;if(mode==='readwrite'){records.clear();for(const [k,v] of draft)records.set(k,v);}tx.oncomplete();});});return r;};return {get:k=>schedule(()=>draft.get(k)),getAllKeys:(range,count)=>schedule(()=>[...draft.keys()].filter(k=>k>=range.lower&&k<range.upper).sort().slice(0,count)),put(v,k){draft.set(k,v);}};}};return tx;}};req.onsuccess();});return req;}};
const scope=g=>({worldId:'w',profileId:'p',generation:g}),actorId='player';
let event,active='a',i=0;
const world={volume:()=> 'clear',grounded:()=>true,residentAt:()=>true,revision:()=>1,lineOfSight:()=>true};
const engine=new MobEngine(world,1),g=engine.spawn('goblin',[1,1,1]),z=engine.spawn('zombie',[2,1,1]),height=engine.get(g).species.body.height,initialHealth=engine.get(g).health;
const legacy=serializeRoster({engine,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[]}});engine.dispose();
const inventory={revision:0,stock:Object.fromEntries(known.map(k=>[k,0])),capacity:Object.fromEntries(known.map(k=>[k,100]))};
const initialState=JSON.stringify({roster:null,inventory,protected:7});
const ports=createStarterCombatPorts({world,readLegacy:()=>legacy,verifyLegacy:()=>true,readAttack:()=>event,verifyAttack:()=>true,verifyNatural:()=>true,readInventory:s=>JSON.parse(s).inventory,replaceInventory:(s,a,i)=>JSON.stringify({...JSON.parse(s),inventory:i})});
async function open(generation){
 const s=scope(generation),owner=ports.makeRosterOwner({scope:s,lease:()=>active===generation,verifyAllWriters:()=>true}),routes=ports.makeRosterRoutes(owner),map=new Map(routes.map(r=>[r.source,r.plan]));map.set('mob:adopt-legacy-roster',owner.migrationPlan);
 return openGameplayTransactions({indexedDB,scope:s,readContext:()=>({...s,actorId,mode:'survival',active:active===generation,writable:true}),canInitialize:()=>true,initialState,validateState:raw=>{const x=JSON.parse(raw);return x.protected===7&&(x.roster===null||owner.validateRoster(x.roster));},plan:(q,raw)=>map.get(q.source)?.(q,raw),commitGuard:owner.guard,lineage:{keyRange:{bound:(lower,upper)=>({lower,upper})},authorize:()=>active===generation}});
}
const a=await open('a');eq((await a.activateLineage({expectedRevision:0})).ok,true);eq((await a.initialize()).ok,true);
const adoption={actorId,source:'mob:adopt-legacy-roster',sourceRevision:'legacy',attemptId:'adopt',expectedRevision:0,evidence:''};eq((await a.commit(adoption)).ok,true);
async function state(tx){const r=await tx.read();eq(r.ok,true);return {rev:r.revision,...JSON.parse(r.state)};}
function inspect(s){const x=restoreRoster(s.roster,world);try{return {g:x.engine.get(g),z:x.engine.get(z),next:x.engine.checkpoint().next};}finally{x.engine.dispose();}}
async function attack(tx,generation,source){const s=await state(tx),attemptId='a'+(++i),q={actorId,source,attemptId,sourceRevision:'r'+i,expectedRevision:s.rev,evidence:''};event={...scope(generation),actorId,attemptId,sourceRevision:q.sourceRevision,mode:'survival',playerAlive:true,rosterChecksum:JSON.parse(s.roster).checksum,hitId:'hit'+i,eye:[0,1+height*.58,1],forward:[1,0,0],worldRevision:1};const result=await tx.commit(q);eq(result.ok,true);return {q,result};}
let s=await state(a);eq(inspect(s).g.health,initialHealth);const first=await attack(a,'a','mob:starter-nonlethal-hit');s=await state(a);eq(inspect(s).g.health,initialHealth-8);eq(s.inventory,inventory);
const prior=await a.snapshot();a.close();active='b';const b=await open('b');eq((await b.activateLineage({previousGeneration:'a',expectedRevision:prior.revision})).ok,true);eq((await b.commit(first.q)).replayed,true);eq((await b.commit(adoption)).replayed,true);eq(inspect(await state(b)).g.health,initialHealth-8);
while(inspect(await state(b)).g.health>8)await attack(b,'b','mob:starter-nonlethal-hit');
const terminal=await attack(b,'b','mob:starter-lethal-hit');s=await state(b);eq(inspect(s).g,undefined);eq(inspect(s).z.species.id,'zombie');eq(inspect(s).next,2);eq(s.inventory.revision,1);
const expected=resolvePreview(lootTables.find(x=>x.sourceRef==='goblin'),{authority:'isolated-preview',sourceRef:'goblin',claimId:'loot:'+g,seed:'seed-1'},known,mobIds);eq(JSON.parse(terminal.result.receipt.outcome).awards,expected.awards);for(const k of known)eq(s.inventory.stock[k],expected.awards.find(x=>x.itemId===k)?.quantity??0);
const defeated=await b.snapshot();b.close();active='c';const c=await open('c');eq((await c.activateLineage({previousGeneration:'b',expectedRevision:defeated.revision})).ok,true);eq((await c.commit(terminal.q)).replayed,true);eq((await c.commit({...adoption,attemptId:'again',expectedRevision:defeated.revision})).reason,'owner-denied');const final=await state(c);eq(final.roster,s.roster);eq(final.inventory,s.inventory);eq(inspect(final).next,2);eq(inspect(final).g,undefined);eq(JSON.parse((await c.snapshot()).raw).receipts,JSON.parse(defeated.raw).receipts);eq(records.get(JSON.stringify(['w','p','a'])),prior.raw);eq(records.get(JSON.stringify(['w','p','b'])),defeated.raw);c.close();
console.log('AU2 real roster lineage storage assertions:',n);
