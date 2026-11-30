import {createCanonicalPreparedWaterRoute} from '../src/age-of-integration/canonical-prepared-water-route.mjs';
import {createLiquidEngine} from '../src/liquids/core/engine.mjs';
import {createLiquidPersistence} from '../src/liquids/core/persistence.mjs';
import {WATER_DEFINITION} from '../src/liquids/water/physics/definition.mjs';
import {createReservedCraftPlan} from '../src/age-of-integration/reserved-craft-settlement.mjs';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]));};
const scope={worldId:'world',profileId:'profile',generation:'g'},actorId='actor',source='finite-1',item='artifice:material:prepared-water-portion',clay='artifice:material:clay-lump',flask='artifice:consumable:sealed-water-flask',recipe='artifice:recipe:sealed-water-flask';
const definitions=[WATER_DEFINITION],engineOptions={definitions,isLoaded:()=>true,isOpen:()=>true},codec=createLiquidPersistence({worldId:scope.worldId,policyId:'water',definitions});
function fixture({units=4,capacity=16,authorized=true,change=()=>{},revoke=0,potable=true,vessel=true}={}){
 const engine=createLiquidEngine(engineOptions);engine.insert(0,0,0,'water',units);engine.insert(1,0,0,'water',5);
 const liquidEncoded=codec.encode(codec.migrateEngineSnapshot(engine.save()));
 let reads=0;
 const route=createCanonicalPreparedWaterRoute({scope,actorId,source,codec,engineOptions,verifyObservation:()=>authorized,readObservation(q,raw){
  const a=JSON.parse(raw),request={world:scope.worldId,policy:'water',source,actor:actorId,attempt:q.attemptId,vessel:'vessel',station:'station',expectedRevision:codec.decode(a.liquidEncoded).revision,cell:[0,0,0]};
  const v={...scope,inventoryRevision:String(a.inventory.revision),canonicalPlacementApproved:true,acquisitionApproved:true,preparationPolicy:'endurance-prepared-water-v1',request,authority:{...request,resident:true,allowed:true,protected:false,finite:true,sourceEligible:true,vesselEligible:true,heatComplete:true,stationEligible:true,creative:false,unitsPerPortion:2}};
  change(v);if(revoke&&++reads>=revoke)v.authority.heatComplete=false;return v;
 }});
 const craft=createReservedCraftPlan({scope,knownIds:[item,clay,flask],readInventory:s=>JSON.parse(s).inventory,replaceInventory:(s,a,inventory)=>JSON.stringify({...JSON.parse(s),inventory}),resolveAttempt(q,s){return {...scope,actorId,attemptId:q.attemptId,recipeId:recipe,inventoryRevision:JSON.parse(s).inventory.revision,claim:'flask:'+q.attemptId,stationId:'station',preparationId:'prep',stationApproved:true,preparationApproved:true,ingredientsApproved:true,acquisitionApproved:true,potableProvenanceApproved:potable,foodSafeVesselApproved:vessel,elapsedTicks:24};}});
 const initialState=JSON.stringify({liquidEncoded,inventory:{revision:0,applied:[],stock:{[item]:0,[clay]:2,[flask]:0},capacity:{[item]:capacity,[clay]:16,[flask]:16}},protected:7});
 const host={scope,initialState,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:s=>JSON.parse(s).protected===7,plan:(q,s)=>q.source===source?route.plan(q,s):craft(q,s)};
 let raw=gameplayTransition(undefined,{kind:'initialize'},host).next;
 return {raw:()=>raw,state:()=>JSON.parse(JSON.parse(raw).state),act(q){const x=gameplayTransition(raw,{kind:'commit',request:q},host);if(Object.hasOwn(x,'next'))raw=x.next;return x.result;}};
}
const q=(attemptId,expectedRevision,sourceRevision,src=source)=>({actorId,source:src,attemptId,expectedRevision,sourceRevision:String(sourceRevision),evidence:''});
const f=fixture(),a=q('water-a',0,0);eq(f.act(a).ok,true);eq(f.state().inventory.stock[item],1);eq(f.state().inventory.revision,1);eq(codec.decode(f.state().liquidEncoded).resident.cells.map(c=>c.units),[2,5]);eq(f.act(a).replayed,true);eq(f.act(q('stale',1,0)).reason,'owner-denied');
const b=q('water-b',1,1);eq(f.act(b).ok,true);eq(f.state().inventory.stock[item],2);eq(codec.decode(f.state().liquidEncoded).resident.cells.map(c=>c.units),[5]);eq(f.act(q('empty',2,2)).reason,'owner-denied');
const before=f.state().liquidEncoded,c=q('craft',2,2,recipe);eq(f.act(c).ok,true);eq(f.state().inventory.stock[item],1);eq(f.state().inventory.stock[clay],1);eq(f.state().inventory.stock[flask],1);eq(f.state().inventory.revision,3);eq(f.state().liquidEncoded,before);eq(f.state().protected,7);eq(f.act(c).replayed,true);
for(const opt of [{units:1},{capacity:0},{authorized:false},{revoke:3},{change:v=>v.inventoryRevision='99'},{change:v=>v.canonicalPlacementApproved=false},{change:v=>v.acquisitionApproved=false},...['finite','sourceEligible','vesselEligible','heatComplete','stationEligible','resident','allowed'].map(k=>({change:v=>v.authority[k]=false})),{change:v=>v.authority.protected=true},{change:v=>v.authority.creative=true}]){const x=fixture(opt),raw=x.raw();eq(x.act(a).reason,'owner-denied');eq(x.raw(),raw);}
for(const opt of [{potable:false},{vessel:false}]){const x=fixture(opt);eq(x.act(a).ok,true);const raw=x.raw();eq(x.act(q('craft',1,1,recipe)).reason,'owner-denied');eq(x.raw(),raw);}
console.log('AU4 canonical prepared water and flask assertions:',n);
