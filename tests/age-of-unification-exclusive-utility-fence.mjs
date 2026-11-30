import {openExclusiveGameplayWorld} from '../src/age-of-integration/exclusive-gameplay-world.mjs';
import {fenceCanonicalUtilityPorts} from '../src/age-of-integration/canonical-utility-field-fence.mjs';
import {createCanonicalResonanceFuelRoute} from '../src/age-of-integration/canonical-resonance-fuel.mjs';
import {describeGenerator} from '../src/resonance/generation24/index.mjs';
let n=0;const eq=(a,b)=>{n++;if(JSON.stringify(a)!==JSON.stringify(b))throw Error('assert '+n+' '+JSON.stringify([a,b]));};
const scope={worldId:'w',profileId:'p',generation:'g'},actorId='player',fuelItemId='artifice:material:dry-twig',descriptor=describeGenerator({id:'standalone',model:'heat',seed:1,anchor:[3,0,0]});
let raw,held=new Set(),alive=true,opens=0,closes=0,upstream=true;
const locks={async request(name,o,fn){if(held.has(name))return fn(null);held.add(name);try{return await fn({name,mode:'exclusive'});}finally{held.delete(name);}}};
const micro=fn=>Promise.resolve().then(fn);
const indexedDB={open(){opens++;const request={};micro(()=>{request.result={close(){closes++;},transaction(){const tx={durability:'strict',objectStore(){return {get(key){const req={};micro(()=>{if(JSON.parse(key).length===2){req.result=undefined;req.onsuccess();return;}req.result=raw;req.onsuccess();micro(()=>tx.oncomplete());});return req;},put(next){raw=next;}};},abort(){tx.onabort();}};return tx;}};request.onsuccess();});return request;}};
const initial={inventory:{revision:0,stock:{[fuelItemId]:2},capacity:{[fuelItemId]:5}},liquidEncoded:'water0',resonanceGenerators:{heat:{nextTick:0},standalone:{descriptor,fuelItemId,nextTick:0}},resonanceCircuits:{circuit:{nextTick:0},other:{nextTick:0}},health:{healthRevision:'h0'},counter:0};
const fuel=createCanonicalResonanceFuelRoute({scope,actorId,descriptor,fuelItemId,verifyWindow:()=>true,readWindow(q,s){const a=JSON.parse(s),tick=a.resonanceGenerators.standalone.nextTick;return {...scope,actorId,attemptId:q.attemptId,instanceKey:descriptor.instanceKey,startTick:tick,inventoryRevision:a.inventory.revision,fuelItemId,fuelUnitsPerItem:1,placementApproved:true,acquisitionApproved:true,mappingApproved:true,fuelBudget:a.inventory.stock[fuelItemId],observations:[{verified:true,observedTick:tick,inputs:{heatPresent:true,fuelUnits:2}}]};}});
const change=(source,fn)=>({source,plan(q,s){const a=JSON.parse(s);fn(a,q);return {claim:source+':'+q.attemptId,state:JSON.stringify(a),outcome:'{}'};}});
// Water and network use controlled route deltas here; original reducers separately qualified.
const routes=[fuel,change('water:prepare',(a,q)=>{a.liquidEncoded='water1';if(q.evidence==='bad')a.resonanceGenerators.heat.nextTick++;}),change('resonance:network:circuit',(a,q)=>{a.resonanceCircuits.circuit.nextTick++;a.resonanceGenerators.heat.nextTick++;if(q.evidence==='bad')a.resonanceCircuits.other.nextTick++;}),change('craft:normal',a=>{a.counter++;}),change('craft:forged-water',a=>{a.liquidEncoded='fake';}),change('craft:forged-energy',a=>{a.resonanceGenerators.heat.nextTick++;}),change('craft:forged-circuit',a=>{a.resonanceCircuits.circuit.nextTick++;})];
const ports={base:{scope,readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,initialState:JSON.stringify(initial),validateState:s=>!!JSON.parse(s).inventory},lease:()=>alive,verifyAllWriters:()=>true,routes,health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}},additionalCommitGuard:()=>upstream};
const options={ports,waterSource:'water:prepare',circuitId:'circuit',generatorId:'heat',standaloneIds:['standalone']};
function throws(fn){try{fn();return false}catch{return true}}
eq(throws(()=>fenceCanonicalUtilityPorts({...options,standaloneIds:['heat']})),true);eq(throws(()=>fenceCanonicalUtilityPorts({...options,ports:{...ports,routes:[...routes,change('resonance:fuel:heat',()=>{})]}})),true);
const guarded=fenceCanonicalUtilityPorts(options),open=()=>openExclusiveGameplayWorld({locks,indexedDB,ports:guarded});
const world=await open();eq((await world.transactions.initialize()).ok,true);eq(held.size,1);
let serial=0;const state=()=>JSON.parse(JSON.parse(raw).state);
const request=(source,sourceRevision='0',evidence='')=>({actorId,source,sourceRevision,evidence,attemptId:'a'+(++serial),expectedRevision:JSON.parse(raw).revision});
async function act(source,ok,rev='0',evidence=''){const q=request(source,rev,evidence),prior=raw,r=await world.transactions.commit(q);eq(r.ok,ok);if(!ok)eq(raw,prior);return q;}
await act('craft:forged-water',false);await act('craft:forged-energy',false);await act('craft:forged-circuit',false);
await act('water:prepare',false,'0','bad');await act('resonance:network:circuit',false,'0','bad');
await act('water:prepare',true);eq(state().liquidEncoded,'water1');
await act('resonance:network:circuit',true);eq(state().resonanceCircuits.circuit.nextTick,1);eq(state().resonanceCircuits.other.nextTick,0);
const q=await act('resonance:fuel:standalone',true);eq(state().inventory.stock[fuelItemId],1);eq(state().resonanceGenerators.standalone.nextTick,1);eq(state().resonanceGenerators.heat.nextTick,1);eq((await world.transactions.commit(q)).replayed,true);
upstream=false;await act('craft:normal',false);upstream=true;await act('craft:normal',true);eq(state().counter,1);
let rejected=false;try{await open()}catch{rejected=true}eq(rejected,true);eq(opens,1);
await world.close();eq(held.size,0);const next=await open();eq((await next.transactions.read()).ok,true);eq((await next.transactions.commit(q)).replayed,true);
alive=false;eq((await next.transactions.read()).reason,'owner-lease');await next.close();eq(closes,2);eq(held.size,0);
console.log('S40 utility fence exclusive assertions',n);
