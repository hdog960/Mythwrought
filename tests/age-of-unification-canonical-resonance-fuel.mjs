import {createCanonicalResonanceFuelRoute} from '../src/age-of-integration/canonical-resonance-fuel.mjs';
import {describeGenerator} from '../src/resonance/generation24/index.mjs';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]));};
const scope={worldId:'w',profileId:'p',generation:'g'},actorId='player',fuel='artifice:material:dry-twig',descriptor=describeGenerator({id:'heat1',model:'heat',seed:1,anchor:[1,2,3]}),source='resonance:fuel:heat1';
function fixture({stock=3,admitted=true,verify=true,change=()=>{},revoke=false}={}){
 let reads=0;
 const route=createCanonicalResonanceFuelRoute({scope,actorId,descriptor,fuelItemId:fuel,verifyWindow:()=>verify,readWindow(q,raw){
  const a=JSON.parse(raw),startTick=a.resonanceGenerators.heat1.nextTick,budget=Math.min(2,a.inventory.stock[fuel]);
  const v={...scope,actorId,attemptId:q.attemptId,instanceKey:descriptor.instanceKey,startTick,inventoryRevision:a.inventory.revision,fuelItemId:fuel,fuelUnitsPerItem:1,placementApproved:true,acquisitionApproved:true,mappingApproved:true,fuelBudget:budget,observations:Array.from({length:3},(_,i)=>({verified:true,observedTick:startTick+i,inputs:{heatPresent:true,fuelUnits:99}}))};
  change(v);if(revoke&&++reads>1)v.mappingApproved=false;return v;
 }});
 const initialState=JSON.stringify({inventory:{revision:0,applied:[],stock:{[fuel]:stock},capacity:{[fuel]:64}},resonanceGenerators:admitted?{heat1:{descriptor,fuelItemId:fuel,nextTick:0}}:{},protected:7});
 const host={scope,initialState,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:s=>JSON.parse(s).protected===7,plan:route.plan};
 let raw=gameplayTransition(undefined,{kind:'initialize'},host).next;
 return {raw:()=>raw,state:()=>JSON.parse(JSON.parse(raw).state),act(q){const x=gameplayTransition(raw,{kind:'commit',request:q},host);if(Object.hasOwn(x,'next'))raw=x.next;return x.result;}};
}
const q=(attemptId,expectedRevision,sourceRevision)=>({actorId,source,attemptId,expectedRevision,sourceRevision:String(sourceRevision),evidence:''});
const f=fixture(),a=q('a',0,0),r=f.act(a);eq(r.ok,true);eq(JSON.parse(r.receipt.outcome).generated,14);eq(JSON.parse(r.receipt.outcome).fuelConsumed,2);eq(JSON.parse(r.receipt.outcome).deliveryAuthorized,false);eq(f.state().inventory.stock[fuel],1);eq(f.state().inventory.revision,1);eq(f.state().resonanceGenerators.heat1.nextTick,3);eq(f.act(a).replayed,true);eq(f.act(q('stale',1,0)).reason,'owner-denied');
const b=f.act(q('b',1,3));eq(b.ok,true);eq(JSON.parse(b.receipt.outcome).generated,7);eq(f.state().inventory.stock[fuel],0);eq(f.state().inventory.revision,2);eq(f.state().resonanceGenerators.heat1.nextTick,6);
const c=f.act(q('c',2,6));eq(c.ok,true);eq(JSON.parse(c.receipt.outcome).generated,0);eq(f.state().inventory.revision,2);eq(f.state().resonanceGenerators.heat1.nextTick,9);eq(f.state().protected,7);
for(const opt of [{admitted:false},{verify:false},{revoke:true},{change:v=>v.fuelBudget=4},{change:v=>v.mappingApproved=false},{change:v=>v.placementApproved=false},{change:v=>v.acquisitionApproved=false},{change:v=>v.fuelUnitsPerItem=2},{change:v=>v.inventoryRevision=1},{change:v=>v.generation='other'},{change:v=>v.observations[1].observedTick=99},{change:v=>v.observations[0].verified=false},{change:v=>v.observations[0].inputs.fuelUnits=-1}]){const x=fixture(opt),before=x.raw();eq(x.act(a).reason,'owner-denied');eq(x.raw(),before);}
const cold=fixture({change:v=>v.observations.forEach(o=>o.inputs.heatPresent=false)});eq(JSON.parse(cold.act(a).receipt.outcome).generated,0);eq(cold.state().inventory.stock[fuel],3);
console.log('AU7 canonical heat fuel settlement assertions:',n);
