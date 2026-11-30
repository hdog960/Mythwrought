import {createStarterLootPlan} from '../src/age-of-integration/starter-loot-settlement.mjs';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {createGuardedGameplayHost} from '../src/age-of-integration/guarded-gameplay-host.mjs';
import {resolvePreview,lootTables,known,mobIds} from '../src/age-of-artifice/lr/loot.mjs';
let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+': '+JSON.stringify([a,b]));};
const scope={worldId:'w',profileId:'p',generation:'g'},actorId='player',source='artifice:loot:mob-death';
const request=(attemptId,expectedRevision)=>({actorId,source,sourceRevision:'death-r1',attemptId,expectedRevision,evidence:'controlled-death'});
function fixture(speciesId,{change=()=>{},verify=true,corrupt=false,cap=100}={}){
 const stock=Object.fromEntries(known.map(k=>[k,0])),capacity=Object.fromEntries(known.map(k=>[k,cap]));
 const initialState=JSON.stringify({health:{healthRevision:'initial'},healthPending:null,adventure:{pendingTrade:null},divinityPending:null,inventory:{revision:0,stock,capacity,applied:[]},protected:7});
 const plan=createStarterLootPlan({scope,readInventory:raw=>JSON.parse(raw).inventory,replaceInventory:(raw,actor,inventory)=>JSON.stringify({...JSON.parse(raw),inventory,...(corrupt?{protected:8}:{})}),resolveDeath(q,raw){const v={...scope,actorId,creditedActorId:actorId,sourceRevision:q.sourceRevision,deathId:'death-1',seed:'world-seed',mode:'survival',defeated:true,natural:true,speciesId,inventoryRevision:JSON.parse(raw).inventory.revision};change(v);return v;},verifyDeath:()=>verify});
 const base={scope,initialState,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:s=>!!JSON.parse(s).inventory};
 const host=createGuardedGameplayHost({base,lease:()=>true,verifyAllWriters:()=>true,routes:[{source,plan}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}}).host;
 let raw=gameplayTransition(undefined,{kind:'initialize'},host).next;
 return {raw:()=>raw,state:()=>JSON.parse(JSON.parse(raw).state),act(q){const x=gameplayTransition(raw,{kind:'commit',request:q},host);if(Object.hasOwn(x,'next'))raw=x.next;return x.result;}};
}
for(const species of mobIds){
 const f=fixture(species),q=request('a',0),result=f.act(q),expected=resolvePreview(lootTables.find(t=>t.sourceRef===species),{authority:'isolated-preview',sourceRef:species,claimId:'loot:death-1',seed:'world-seed'},known,mobIds);
 eq(result.ok,true);eq(result.receipt.claim,'loot:death-1');eq(JSON.parse(result.receipt.outcome).awards,expected.awards);eq(f.state().inventory.revision,1);
 for(const k of known)eq(f.state().inventory.stock[k],expected.awards.find(a=>a.itemId===k)?.quantity??0);
 eq(f.state().inventory.applied,[]);eq(f.state().protected,7);const saved=f.raw();eq(f.act(q).replayed,true);eq(f.raw(),saved);eq(f.act(request('different',1)).reason,'semantic-duplicate');eq(f.raw(),saved);
}
for(const opt of [{verify:false},{corrupt:true},{change:v=>v.defeated=false},{change:v=>v.natural=false},{change:v=>v.mode='creative'},{change:v=>v.creditedActorId='other'},{change:v=>v.generation='other'},{change:v=>v.sourceRevision='old'},{change:v=>v.inventoryRevision=2},{change:v=>v.deathId='bad/id'},{change:v=>v.speciesId='unmapped'}]){const f=fixture('goblin',opt),old=f.raw();eq(f.act(request('a',0)).reason,'owner-denied');eq(f.raw(),old);}
const winning=mobIds.find(s=>resolvePreview(lootTables.find(t=>t.sourceRef===s),{authority:'isolated-preview',sourceRef:s,claimId:'loot:death-1',seed:'world-seed'},known,mobIds).awards.length);
eq(!!winning,true);const full=fixture(winning,{cap:0}),old=full.raw();eq(full.act(request('a',0)).reason,'owner-denied');eq(full.raw(),old);
console.log('AU3 starter loot assertions:',n);
