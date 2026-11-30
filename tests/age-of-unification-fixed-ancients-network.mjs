import assert from 'node:assert/strict';
import {composeCanonicalAncientsEnergyPorts} from '../src/age-of-integration/canonical-ancients-energy.mjs';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {describeGenerator} from '../src/resonance/generation24/index.mjs';
import {createContinuityCodec} from '../src/age-of-ancients/portable-continuity.mjs';
import {knownLifecycle,blessingPolicy} from '../src/age-of-ancients/blessing-policy.mjs';
const scope={worldId:'w',profileId:'p',generation:'g1'},actorId='actor',worldKey='world',ps={worldKey,actorId},codec=createContinuityCodec();
const descriptor=describeGenerator({id:'heat',model:'heat',seed:1,anchor:[0,0,0]}),fuelItemId='artifice:material:dry-twig';
const initial={ancientsEncoded:codec.encode({version:1,...ps,records:[],blessings:blessingPolicy.initial(worldKey)},ps),inventory:{revision:0,stock:{[fuelItemId]:2},capacity:{[fuelItemId]:5}},resonanceGenerators:{heat:{descriptor,fuelItemId,nextTick:0}},resonanceCircuits:{circuit:{generator:'heat',nextTick:0,topologyRevision:'r1',devices:[{id:'shrine-device',demand:5,priority:0},{id:'remote',demand:3,priority:1}],stores:[{id:'battery',capacity:10,charge:0,inputRate:8,outputRate:8}]}},other:{keep:true}};
let obs,physical=true,policy=true,topology=true;
const identity=knownLifecycle.create(worldKey,'warrior',[2,0,0]).identity,other=knownLifecycle.create(worldKey,'guardian',[3,0,0]).identity;
const readWindow=(q,raw)=>{const a=JSON.parse(raw),tick=a.resonanceGenerators.heat.nextTick;return {...scope,actorId,attemptId:q.attemptId,instanceKey:descriptor.instanceKey,startTick:tick,inventoryRevision:a.inventory.revision,fuelItemId,fuelUnitsPerItem:1,placementApproved:true,acquisitionApproved:true,mappingApproved:true,fuelBudget:a.inventory.stock[fuelItemId],observations:[{verified:true,observedTick:tick,inputs:{heatPresent:true,fuelUnits:2}}]};};
const readTopology=(q,raw)=>{const r=JSON.parse(raw).resonanceCircuits.circuit;return {...scope,actorId,attemptId:q.attemptId,circuitId:'circuit',tick:r.nextTick,topologyRevision:r.topologyRevision,channels:[{id:'wire',x:1,y:0,z:0,loaded:true}],endpoints:[{id:'heat',x:0,y:0,z:0,loaded:true},{id:'shrine-device',x:2,y:0,z:0,loaded:true},{id:'remote',x:20,y:0,z:0,loaded:true},{id:'battery',x:1,y:0,z:1,loaded:true}],devices:r.devices,stores:r.stores};};
const options={ports:{base:{scope,initialState:JSON.stringify(initial),readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:r=>!!JSON.parse(r).inventory},routes:[]},network:{scope,actorId,circuitId:'circuit',descriptor,fuelItemId,readWindow,verifyWindow:()=>true,readTopology,verifyTopology:()=>topology},ancients:{scope,actorId,worldKey,readObservation:()=>obs,verifyObservation:()=>true,verifyDelivery:()=>true,verifyRemoval:()=>true},verifyPhysicalDelivery:f=>physical&&f.identity===identity&&f.device.id==='shrine-device',verifyCreatorPolicy:f=>policy&&f.grant.delivered===5};
const ports=composeCanonicalAncientsEnergyPorts(options);
const host={...ports.base,plan:(q,r)=>ports.routes.find(x=>x.source===q.source)?.plan(q,r),commitGuard:ports.additionalCommitGuard};
let raw=gameplayTransition(undefined,{kind:'initialize'},host).next;assert.ok(raw);
let serial=0;
const state=()=>JSON.parse(JSON.parse(raw).state),anc=()=>codec.decode(state().ancientsEncoded,ps);
function req(source,sourceRevision){return {actorId,source,sourceRevision,attemptId:'a'+(++serial),expectedRevision:JSON.parse(raw).revision,evidence:''};}
function apply(q,ok){const r=gameplayTransition(raw,{kind:'commit',request:q},host);assert.equal(r.result.ok,ok);if(ok){assert.ok(r.next);raw=r.next;}else assert.equal(r.next,undefined);return r;}
function shrine(kind,who,delivery,ok,extra={}){const q=req('ancients:'+kind,'v'+serial);obs={...scope,...ps,identity:who,kind,attemptId:q.attemptId,sourceRevision:q.sourceRevision,shrineRevision:anc().records.find(x=>x.identity===who)?.revision??0,physicalVisit:true,naturalObservation:true,connected:true,powered:true,slotRevision:anc().blessings.revision,slot:0,delivery,...extra};return apply(q,ok);}
const d={deliveryAuthorized:true,receiptRevision:1,circuitId:'circuit',deviceId:'shrine-device',tick:0,topologyRevision:'r1'};
shrine('discover',identity,d,true);shrine('discover',other,d,true);
topology=false;apply(req('resonance:network:circuit','0'),false);assert.equal(state().inventory.stock[fuelItemId],2);topology=true;
const networkQ=req('resonance:network:circuit','0'),first=apply(networkQ,true),o=JSON.parse(first.result.receipt.outcome);
assert.equal(o.deliveryAuthorized,false);assert.deepEqual(o.allocationScope,scope);assert.equal(o.generated,7);assert.equal(o.fuelConsumed,1);assert.deepEqual(o.grants,[{id:'shrine-device',delivered:5},{id:'remote',delivered:0}]);assert.equal(state().inventory.stock[fuelItemId],1);assert.equal(state().resonanceCircuits.circuit.stores[0].charge,2);
const replay=gameplayTransition(raw,{kind:'commit',request:networkQ},host);assert.equal(replay.result.replayed,true);assert.equal(replay.next,undefined);
d.receiptRevision=first.result.receipt.revision;
physical=false;shrine('connection',identity,d,false);physical=true;policy=false;shrine('connection',identity,d,false);policy=true;
shrine('connection',identity,{...d,deviceId:'remote'},false);shrine('connection',identity,d,true);shrine('connection',other,d,false);
shrine('select',identity,d,true);assert.equal(anc().blessings.slots[0].shrineIdentity,identity);
const second=apply(req('resonance:network:circuit','1'),true);assert.equal(state().inventory.stock[fuelItemId],0);assert.equal(state().resonanceCircuits.circuit.stores[0].charge,4);
shrine('connection',identity,d,true,{connected:false,powered:false});shrine('connection',identity,d,false);
const fresh={...d,receiptRevision:second.result.receipt.revision,tick:1};shrine('connection',identity,fresh,true);
const third=apply(req('resonance:network:circuit','2'),true);assert.equal(JSON.parse(third.result.receipt.outcome).generated,0);assert.equal(JSON.parse(third.result.receipt.outcome).grants[0].delivered,0);
shrine('connection',identity,fresh,true,{connected:false,powered:false});shrine('connection',identity,{...fresh,tick:2,receiptRevision:third.result.receipt.revision},false);
shrine('destroy',identity,fresh,true);shrine('discover',identity,fresh,false);assert.equal(anc().records.find(x=>x.identity===identity).destroyed,true);assert.deepEqual(state().other,initial.other);
