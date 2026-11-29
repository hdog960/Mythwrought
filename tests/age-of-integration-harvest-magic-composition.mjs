// Controlled same-aggregate fixture only; exact GH/MA/SE roots required, no live reward.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {createButtonMushroomPlan} from '../src/age-of-integration/button-mushroom-settlement.mjs';
import {createMagicalRestorationPlan} from '../src/age-of-integration/magical-restoration-settlement.mjs';
const load=(root,n)=>{if(!process.env[root])throw Error('Pinned owner root required');return import(pathToFileURL(resolve(process.env[root],n)).href);};
const {proposeButtonMushroomHarvest}=await load('GI_HARVEST_ROOT','button-mushroom.mjs');
const {prepareHarvestGIRequest}=await load('GI_HARVEST_ROOT','gi2-review.mjs');
const {prepareMendersSigilProposal}=await load('GI_ARCANA_ROOT','restoration-proposal.mjs');
const {MENDERS_SIGIL}=await load('GI_ARCANA_ROOT','restoration-catalyst.mjs');
const {reduceMagicalRestoration}=await load('GI_ENDURANCE_ROOT','player-health.mjs');
// BEGIN DIRECT SUITE
let checks=0;const eq=(a,b)=>{checks++;if(!Object.is(a,b))throw Error(JSON.stringify({a,b}));};
const scope={worldId:'w',profileId:'p',generation:'g'},actorId='a';
function session(initial,plan){
 const host={scope,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify(initial),validateState:x=>{try{return !!JSON.parse(x);}catch{return false;}},plan};
 let raw=gameplayTransition(undefined,{kind:'initialize'},host).next;
 return {raw:()=>raw,state:()=>JSON.parse(JSON.parse(raw).state),act(kind,request){const x=gameplayTransition(raw,{kind,request},host);if(Object.hasOwn(x,'next'))raw=x.next;return x.result;}};
}
const instanceKey='nb1:scene48%3Abutton-mushroom:179:1,10,2:0',source='gh-nb1:scene48:button-mushroom:179:1/10/2:0';
const descriptor={kind:'planned-fungal-candidate',eligibility:'unverified',instanceKey,sceneId:'scene48:button-mushroom',seed:179,anchor:[1,10,2],generator:'fixture-generator'};
const h={version:'harvest-activity-v1',world:'w',profile:'p',actor:actorId,attempt:'a1',source,kind:'foraging',outcome:'harvest-request',cell:[1,10,2],expectedRevision:7};
const prepared=prepareHarvestGIRequest(h,scope,{authorized:true,generation:'g',actorId,source,sourceRevision:7,attemptId:'a1',aggregateRevision:0,bytes:'controlled'});eq(prepared.ok,true);
const q=prepared.request;
function fungal({change=()=>{},write='normal',depleted=false}={}){
 let calls=0;
 const plan=createButtonMushroomPlan({scope,readState:raw=>JSON.parse(raw),proposeButtonMushroomHarvest,
 resolveAttempt(q,raw){const b=JSON.parse(raw),v={generation:'g',inventoryRevision:b.inventoryRevision,claim:source,sourcePlacementApproved:true,acquisitionApproved:true,request:h,descriptor,
 host:{...h,authorized:true,generation:'g',generator:descriptor.generator,seed:179,instanceKey,revision:b.sourceRevision,mounted:true,resident:true,natural:true,placed:false,protected:false,allowed:true,creative:false,depleted:b.depleted,available:true,toolId:'artifice:tool:foragers-sickle',toolEligible:true,obstructed:false,distance:3}};change(v);return v;},
 applyHarvest(raw,d){calls++;const b=JSON.parse(raw);return JSON.stringify({...b,sourceRevision:write==='stale'?b.sourceRevision:d.nextSourceRevision,depleted:write!=='no-deplete',units:b.units+(write==='no-award'?0:write==='double'?2:1),inventoryRevision:write==='stale-inventory'?'i0':'i1'});}});
 return {...session({instanceKey,sourceRevision:7,depleted,units:2,inventoryRevision:'i0'},plan),calls:()=>calls};
}
const f=fungal(),result=f.act('commit',q);eq(result.ok,true);eq(f.state().units,3);eq(f.state().depleted,true);eq(f.state().sourceRevision,8);eq(JSON.parse(result.receipt.outcome).itemId,'artifice:material:button-mushroom');
const saved=f.raw();eq(f.act('recover',q).replayed,true);eq(f.act('commit',q).replayed,true);eq(f.raw(),saved);eq(f.calls(),1);
for(const opt of [{depleted:true},{change:v=>v.sourcePlacementApproved=false},{change:v=>v.acquisitionApproved=false},{change:v=>v.host.resident=false},{change:v=>v.host.natural=false},{change:v=>v.host.placed=true},{change:v=>v.host.protected=true},{change:v=>v.host.toolEligible=false},{change:v=>v.host.obstructed=true},{change:v=>v.host.creative=true},{change:v=>v.host.distance=7},{change:v=>v.host.revision=8},{change:v=>v.generation='other'}]){
 const f=fungal(opt),raw=f.raw();eq(f.act('commit',q).reason,'owner-denied');eq(f.raw(),raw);eq(f.calls(),0);
}
for(const write of ['stale','no-deplete','no-award','double','stale-inventory']){
 const f=fungal({write}),raw=f.raw();eq(f.act('commit',q).reason,'owner-denied');eq(f.raw(),raw);eq(f.calls(),1);eq(f.act('recover',q).reason,'not-committed');
}
const mq={actorId,source:MENDERS_SIGIL.id,sourceRevision:'r1',attemptId:'a1',expectedRevision:0,evidence:'controlled'};
function magic(health,max,change=()=>{}){
 let calls=0;
 const plan=createMagicalRestorationPlan({scope,catalyst:MENDERS_SIGIL,readState:raw=>JSON.parse(raw),reduceMagicalRestoration,
 resolveAttempt(q,raw){const b=JSON.parse(raw),c={worldId:'w',profileId:'p',actorId,sessionId:'s',attemptId:q.attemptId,sourceId:q.source,sourceRevision:q.sourceRevision,target:'self',targetActorId:actorId,active:true,visible:true,creative:false,inCombat:false,interrupted:false,hostileEngagement:false,cancelled:false,ownerDecision:'eligible',magicOwnerDecision:'eligible',replayStatus:'unused',healthRevision:b.health.healthRevision,policyRevision:'p1',maxRecovery:20};const v={generation:'g',sourceRevision:q.sourceRevision,inventoryRevision:b.inventoryRevision,availableUnits:b.units,acquisitionApproved:true,claim:'test:magic:a1',context:c};change(v);return {...v,proposal:prepareMendersSigilProposal(b.health,c,true)};},
 applyRestoration(raw,d){calls++;const b=JSON.parse(raw);return JSON.stringify({...b,units:b.units-1,inventoryRevision:'i1',health:{...b.health,health:d.healthAfter,healthRevision:'h1'}});}});
 return {...session({health:{health,healthMax:max,healthRevision:'h0'},units:2,inventoryRevision:'i0'},plan),calls:()=>calls};
}
for(const [hp,max] of [[70.5,100],[149.75,150],[0.25,150]]){
 const f=magic(hp,max),r=f.act('commit',mq);eq(r.ok,true);eq(f.state().health.health,Math.min(max,hp+20));eq(f.state().units,1);const saved=f.raw();eq(f.act('commit',mq).replayed,true);eq(f.raw(),saved);eq(f.calls(),1);
}
for(const change of [v=>v.acquisitionApproved=false,v=>v.context.magicOwnerDecision='denied',v=>v.context.targetActorId='other',v=>v.context.inCombat=true,v=>v.context.healthRevision='stale']){
 const f=magic(70,100,change),raw=f.raw();eq(f.act('commit',mq).reason,'owner-denied');eq(f.raw(),raw);eq(f.calls(),0);
}
console.log('New GH and MA owner proposal composition assertions:',checks);
// END DIRECT SUITE
