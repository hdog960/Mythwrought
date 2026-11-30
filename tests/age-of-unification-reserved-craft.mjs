import {createReservedCraftPlan} from '../src/age-of-integration/reserved-craft-settlement.mjs';
import {createGuardedGameplayHost} from '../src/age-of-integration/guarded-gameplay-host.mjs';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
let n=0;const eq=(a,b)=>{n++;if(!Object.is(a,b))throw Error('assert '+n+': '+JSON.stringify([a,b]));};
const scope={worldId:'w',profileId:'p',generation:'g'},actorId='player',m='artifice:material:button-mushroom',ration='artifice:consumable:trail-ration',portion='artifice:material:prepared-water-portion',clay='artifice:material:clay-lump',flask='artifice:consumable:sealed-water-flask',knownIds=[m,ration,portion,clay,flask];
const rq=(source,attemptId,expectedRevision,sourceRevision=expectedRevision)=>({actorId,source,sourceRevision:String(sourceRevision),attemptId,expectedRevision,evidence:'controlled-owner-evidence'});
const rr='artifice:recipe:trail-ration',fr='artifice:recipe:sealed-water-flask';
function setup({change=()=>{},corrupt=false,cap=2}={}){
 const initialState=JSON.stringify({health:{healthRevision:'initial'},healthPending:null,adventure:{pendingTrade:null},divinityPending:null,inventory:{revision:0,applied:[],stock:{[m]:4,[ration]:0,[portion]:1,[clay]:1,[flask]:0},capacity:{[m]:4,[ration]:cap,[portion]:1,[clay]:1,[flask]:1}}});
 const plan=createReservedCraftPlan({scope,knownIds,readInventory:raw=>JSON.parse(raw).inventory,replaceInventory:(raw,actor,inventory)=>JSON.stringify({...JSON.parse(raw),inventory,...(corrupt?{unexpected:1}:{})}),resolveAttempt(q,raw){const v={...scope,actorId,attemptId:q.attemptId,recipeId:q.source,inventoryRevision:JSON.parse(raw).inventory.revision,claim:'craft:'+q.attemptId,stationId:'controlled-station',preparationId:'controlled-prep',stationApproved:true,preparationApproved:true,ingredientsApproved:true,acquisitionApproved:true,potableProvenanceApproved:true,foodSafeVesselApproved:true,elapsedTicks:24};change(v);return v;}});
 const base={scope,initialState,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:s=>!!JSON.parse(s).inventory};
 const host=createGuardedGameplayHost({base,lease:()=>true,verifyAllWriters:()=>true,routes:[{source:rr,plan},{source:fr,plan}],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}}).host;
 let raw=gameplayTransition(undefined,{kind:'initialize'},host).next;
 return {raw:()=>raw,state:()=>JSON.parse(JSON.parse(raw).state),act(request){const x=gameplayTransition(raw,{kind:'commit',request},host);if(Object.hasOwn(x,'next'))raw=x.next;return x.result;}};
}
const f=setup(),r=f.act(rq(rr,'r1',0));eq(r.ok,true);eq(f.state().inventory.stock[m],2);eq(f.state().inventory.stock[ration],1);eq(f.state().inventory.revision,1);eq(JSON.parse(r.receipt.outcome).recipeId,rr);eq(JSON.parse(r.receipt.outcome).stationId,'controlled-station');
const after=f.raw();eq(f.act(rq(rr,'r1',0)).replayed,true);eq(f.raw(),after);
eq(f.act(rq(fr,'f1',1)).ok,true);eq(f.state().inventory.stock[portion],0);eq(f.state().inventory.stock[clay],0);eq(f.state().inventory.stock[flask],1);eq(f.state().inventory.stock[m],2);
eq(f.act(rq(rr,'r2',2)).ok,true);eq(f.state().inventory.stock[ration],2);eq(f.act(rq(rr,'r3',3)).reason,'owner-denied');eq(f.act(rq(fr,'f2',3)).reason,'owner-denied');
for(const key of ['stationApproved','preparationApproved','ingredientsApproved','acquisitionApproved']){const x=setup({change:v=>v[key]=false}),old=x.raw();eq(x.act(rq(rr,'denied',0)).reason,'owner-denied');eq(x.raw(),old);}
for(const key of ['potableProvenanceApproved','foodSafeVesselApproved']){const x=setup({change:v=>v[key]=false});eq(x.act(rq(fr,'denied',0)).reason,'owner-denied');}
for(const opt of [{change:v=>v.elapsedTicks=23},{change:v=>v.generation='other'},{change:v=>v.inventoryRevision=9},{change:v=>v.recipeId=fr},{change:v=>v.actorId='other'},{corrupt:true},{cap:0}]){const x=setup(opt),old=x.raw();eq(x.act(rq(rr,'denied',0)).reason,'owner-denied');eq(x.raw(),old);}
const x=setup();eq(x.act(rq(rr,'stale',0,5)).reason,'owner-denied');eq(x.act(rq('unknown','unknown',0)).reason,'owner-denied');console.log('AU3 guarded reserved crafting assertions:',n);
