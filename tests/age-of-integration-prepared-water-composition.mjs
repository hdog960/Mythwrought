// Exact Liquid and Survival source roots; controlled host and aggregate only.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {createPreparedWaterPlan} from '../src/age-of-integration/prepared-water-settlement.mjs';
const load=(root,n)=>{if(!process.env[root])throw Error('Pinned owner root required');return import(pathToFileURL(resolve(process.env[root],n)).href);};
const {createLiquidEngine}=await load('GI_LIQUID_ROOT','core/engine.mjs');
const {createLiquidPersistence}=await load('GI_LIQUID_ROOT','core/persistence.mjs');
const {WATER_DEFINITION}=await load('GI_LIQUID_ROOT','water/physics/definition.mjs');
const {createPreparedWaterStage}=await load('GI_LIQUID_ROOT','water/content/prepared-water-stage.mjs');
const {preparedWaterPreparation}=await load('GI_ENDURANCE_ROOT','starter-acquisition.mjs');
// BEGIN DIRECT SUITE
let checks=0;const eq=(a,b)=>{checks++;if(!Object.is(a,b))throw Error(JSON.stringify({a,b}));};
const scope={worldId:'world',profileId:'profile',generation:'g'},actorId='actor',source='finite-1';
const definitions=[WATER_DEFINITION],engineOptions={definitions,isLoaded:()=>true,isOpen:()=>true};
const codec=createLiquidPersistence({worldId:'world',policyId:'water',definitions});
const mkLiquid=(units,count=1)=>{const engine=createLiquidEngine(engineOptions);for(let i=0;i<count;i++)if(!engine.insert(i,0,0,'water',units))throw Error('fixture insert');return codec.encode(codec.migrateEngineSnapshot(engine.save()));};
function fixture({units=8,change=()=>{},write='normal',authorityChange=()=>{},count=1}={}){
 let calls=0,lease;
 const liquidEncoded=mkLiquid(units,count);
 const stage=createPreparedWaterStage({codec,createLiquidEngine,engineOptions,readAuthority:()=>lease,unitsPerPortion:preparedWaterPreparation.unitsPerPortion}).stage;
 const plan=createPreparedWaterPlan({scope,preparation:preparedWaterPreparation,codec,stage,readState:raw=>JSON.parse(raw),
 resolveAttempt(q,raw){const b=JSON.parse(raw),old=codec.decode(b.liquidEncoded),h={world:'world',policy:'water',source,actor:actorId,attempt:q.attemptId,vessel:'vessel',station:'station',expectedRevision:old.revision,cell:[0,0,0]};
 lease={...h,resident:true,allowed:true,protected:false,finite:true,sourceEligible:true,vesselEligible:true,heatComplete:true,stationEligible:true,creative:false,unitsPerPortion:2};authorityChange(lease);
 const v={...scope,inventoryRevision:b.inventoryRevision,claim:'water:'+q.attemptId,canonicalPlacementApproved:true,acquisitionApproved:true,preparationPolicy:preparedWaterPreparation.policyId,request:h};change(v);return v;},
 applyPreparation(raw,d){calls++;const b=JSON.parse(raw);return JSON.stringify({...b,liquidEncoded:write==='no-debit'?b.liquidEncoded:d.liquidEncoded,units:b.units+(write==='no-credit'?0:write==='double-credit'?2:1),inventoryRevision:write==='stale-inventory'?'i0':'i'+calls,padding:write==='oversize'?'x'.repeat(65536):b.padding});}});
 const initial=JSON.stringify({liquidEncoded,units:0,inventoryRevision:'i0',padding:''});
 const host={scope,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,initialState:initial,validateState:raw=>{try{const x=JSON.parse(raw);return codec.encode(codec.decode(x.liquidEncoded))===x.liquidEncoded&&Number.isSafeInteger(x.units);}catch{return false;}},plan};
 const init=gameplayTransition(undefined,{kind:'initialize'},host);let raw=init.next;
 return {initial,init,raw:()=>raw,calls:()=>calls,state:()=>JSON.parse(JSON.parse(raw).state),act(kind,request){const x=gameplayTransition(raw,{kind,request},host);if(Object.hasOwn(x,'next'))raw=x.next;return x.result;}};
}
const q=(n=0,extra={})=>({actorId,source,sourceRevision:String(n),attemptId:'a'+n,expectedRevision:n,evidence:'controlled',...extra});
const f=fixture();
for(let i=0;i<4;i++){const r=f.act('commit',q(i));eq(r.ok,true);eq(r.receipt.revision,i+1);eq(f.state().units,i+1);const w=codec.decode(f.state().liquidEncoded);eq(w.revision,i+1);eq(w.resident.cells[0]?.units??0,6-i*2);eq(JSON.parse(r.receipt.outcome).liquidUnits,2);
 const raw=f.raw();eq(f.act('recover',q(i)).replayed,true);eq(f.act('commit',q(i)).replayed,true);eq(f.raw(),raw);eq(f.calls(),i+1);}
eq(f.act('commit',q(4)).reason,'owner-denied');eq(f.calls(),4);
for(const opt of [{units:1},{change:v=>v.canonicalPlacementApproved=false},{change:v=>v.acquisitionApproved=false},{change:v=>v.generation='other'},{change:v=>v.profileId='other'},{change:v=>v.inventoryRevision='old'},{change:v=>v.preparationPolicy='wrong'},{change:v=>v.request.expectedRevision=1},{change:v=>v.request.vessel='x'.repeat(129)},
 ...['finite','sourceEligible','vesselEligible','heatComplete','stationEligible','resident','allowed'].map(k=>({authorityChange:v=>v[k]=false})),{authorityChange:v=>v.protected=true},{authorityChange:v=>v.creative=true}]){
 const f=fixture(opt),raw=f.raw();eq(f.act('commit',q()).reason,'owner-denied');eq(f.raw(),raw);eq(f.calls(),0);}
for(const write of ['no-debit','no-credit','double-credit','stale-inventory','oversize']){const f=fixture({write}),raw=f.raw();eq(f.act('commit',q()).reason,'owner-denied');eq(f.raw(),raw);eq(f.calls(),1);eq(f.act('recover',q()).reason,'not-committed');}
const stale=fixture();eq(stale.act('commit',q(0,{sourceRevision:'1'})).reason,'owner-denied');eq(stale.calls(),0);
const large=fixture({count:1500});eq(large.initial.length>65536,true);eq(large.init.result.reason,'initialization-denied');eq(large.calls(),0);
console.log('GI2 prepared water composition assertions:',checks);
// END DIRECT SUITE
