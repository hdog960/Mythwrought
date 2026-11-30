import {createCanonicalDurableStarterCombat} from '../src/age-of-integration/canonical-durable-starter-combat.mjs';
import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {MobEngine} from '../src/mobs/engine.mjs';
import {serializeRoster,restoreRoster} from '../src/mobs/roster-persistence.mjs';
import {known,resolvePreview,lootTables,mobIds} from '../src/age-of-artifice/lr/loot.mjs';
let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]));};
const scope={worldId:'w',profileId:'p',generation:'g'},actorId='player';
let raw,alive=true,writers=true,allowed=true,visible=true,cancelOK=true,input,seq=0,mode='normal',opens=0,closes=0;
const world={volume:()=> 'clear',grounded:()=>true,residentAt:()=>true,revision:()=>1,lineOfSight:()=>visible};
const engine=new MobEngine(world,1),g=engine.spawn('goblin',[1,1,1]),z=engine.spawn('zombie',[2,1,1]),height=engine.get(g).species.body.height;
const legacy=serializeRoster({engine,companions:{checkpoint:()=>({capacity:2,slots:[]})},animals:{checkpoint:()=>[]}});engine.dispose();
const inventory={revision:0,stock:Object.fromEntries(known.map(k=>[k,0])),capacity:Object.fromEntries(known.map(k=>[k,100]))};
const initial={roster:null,inventory,protected:7};
const held=new Set(),locks={async request(name,o,fn){if(held.has(name))return fn(null);held.add(name);try{return await fn({name,mode:'exclusive'});}finally{held.delete(name);}}};
const micro=fn=>Promise.resolve().then(fn);
const indexedDB={open(){opens++;const request={};micro(()=>{request.result={close(){closes++;},transaction(){const tx={durability:'strict',objectStore(){return {get(key){const req={};micro(()=>{if(JSON.parse(key).length===2){req.result=undefined;req.onsuccess();return;}req.result=raw;req.onsuccess();micro(()=>tx.oncomplete());});return req;},put(next){raw=next;}};},abort(){tx.onabort();}};return tx;}};request.onsuccess();});return request;}};
const ports={base:{scope,initialState:JSON.stringify(initial),readContext:()=>({...scope,actorId,mode:'survival',writable:true,active:true}),canInitialize:()=>true,validateState:s=>JSON.parse(s).protected===7},lease:()=>alive,verifyAllWriters:()=>writers,routes:[{source:'other:write',plan(q,s){return {claim:'other:'+q.attemptId,state:s,outcome:'{}'}}}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}};
const opts={ports,actorId,readInput:()=>input,verifyInput:()=>allowed,makeBookkeeping:f=>({...f,attemptId:(f.source==='mob:attack-reserve'?'reserve-':'clear-')+f.expectedRevision}),authorizeReserve:()=>allowed,authorizeCancel:()=>cancelOK,combat:{world,readLegacy:()=>legacy,verifyLegacy:()=>true,verifyNatural:()=>true,readInventory:s=>JSON.parse(s).inventory,replaceInventory:(s,a,i)=>JSON.stringify({...JSON.parse(s),inventory:i})}};
let capture,mounted;
async function open(){capture=createCanonicalDurableStarterCombat(opts);mounted=await openExclusiveGameplayWorld({locks,indexedDB,ports:capture.ports});capture.attach({...mounted,transactions:{...mounted.transactions,async commit(q){if(q.source.startsWith('mob:starter-')&&mode==='drop')throw Error('lost before write');const r=await mounted.transactions.commit(q);if(q.source.startsWith('mob:starter-')&&mode==='lost')throw Error('lost after write');return r;}}});}
const state=()=>JSON.parse(JSON.parse(raw).state),rev=()=>JSON.parse(raw).revision;
function health(id){const x=restoreRoster(state().roster,world);try{return x.engine.get(id)?.health??null;}finally{x.engine.dispose();}}
function aim(){seq++;input={attemptId:'a'+seq,hitId:'hit'+seq,sourceRevision:'r'+seq,eye:[0,1+height*.58,1],forward:[1,0,0],worldRevision:1,playerAlive:true};}
await open();eq((await mounted.transactions.initialize()).ok,true);eq((await mounted.transactions.commit({actorId,source:'mob:adopt-legacy-roster',sourceRevision:'legacy',attemptId:'adopt',expectedRevision:0,evidence:''})).ok,true);eq(state().roster,legacy);eq(health(g),31);
aim();visible=false;eq((await capture.attack()).reason,'attack-denied');eq(rev(),1);visible=true;
mode='lost';const first=await capture.attack();eq(first.ok,true);eq(first.receipt.request.source,'mob:starter-nonlethal-hit');eq(health(g),23);eq(state().inventory,inventory);eq(state().attackPending,null);eq(rev(),4);
eq((await capture.attack()).reason,'hit-replayed');eq(rev(),4);
aim();mode='drop';eq((await capture.attack()).reason,'unresolved');eq(state().attackPending.request.attemptId,input.attemptId);eq(health(g),23);eq((await mounted.transactions.commit({actorId,source:'other:write',sourceRevision:'r',attemptId:'other',expectedRevision:rev(),evidence:''})).ok,false);
const delayed=state().attackPending.request;await mounted.close();capture.retire();await open();eq((await capture.recover()).reason,'unresolved');cancelOK=false;eq((await capture.recover({cancel:true})).ok,false);cancelOK=true;eq((await capture.recover({cancel:true})).status,'cancelled');eq((await mounted.transactions.commit(delayed)).ok,false);eq(health(g),23);
mode='normal';while(health(g)>8){aim();const old=health(g),r=await capture.attack();eq(r.ok,true);eq(health(g),old-8);eq(state().inventory,inventory);}
const neighbor=health(z);aim();const final=await capture.attack();eq(final.ok,true);eq(final.receipt.request.source,'mob:starter-lethal-hit');eq(health(g),null);eq(health(z),neighbor);eq(state().inventory.revision,1);const expected=resolvePreview(lootTables.find(x=>x.sourceRef==='goblin'),{authority:'isolated-preview',sourceRef:'goblin',claimId:'loot:'+g,seed:'seed-1'},known,mobIds);eq(JSON.parse(final.receipt.outcome).awards,expected.awards);eq(state().protected,7);eq(state().attackPending,null);
eq((await capture.attack()).reason,'hit-replayed');writers=false;eq((await capture.attack()).reason,'lease-or-busy');await mounted.close();eq(held.size,0);eq(opens,2);eq(closes,2);
console.log('S46 durable original starter combat assertions',n);
