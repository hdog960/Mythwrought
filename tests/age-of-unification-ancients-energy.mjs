import assert from 'node:assert/strict';
import {composeCommittedAncientsEnergy} from '../src/age-of-integration/ancients-committed-energy-guard.mjs';
import {createGuardedGameplayHost} from '../src/age-of-integration/guarded-gameplay-host.mjs';
import {gameplayTransition} from '../src/age-of-integration/gameplay-transactions.mjs';
import {createContinuityCodec} from '../src/age-of-ancients/portable-continuity.mjs';
import {knownLifecycle,blessingPolicy} from '../src/age-of-ancients/blessing-policy.mjs';
const scope={worldId:'w',profileId:'p',generation:'g1'},actorId='actor',worldKey='world',ps={actorId,worldKey},codec=createContinuityCodec();
const initial={ancientsEncoded:codec.encode({version:1,...ps,records:[],blessings:blessingPolicy.initial(worldKey)},ps),resonanceCircuits:{circuit:{generator:'heat',nextTick:0,topologyRevision:'r1',devices:[{id:'shrine-device',demand:5},{id:'remote',demand:3}]}},health:{healthRevision:'h0'}};
// Controlled committed accounting fixture. Actual allocation separately qualified in S37.
const networkRoute={source:'resonance:network:circuit',plan(q,raw){const a=JSON.parse(raw),row=a.resonanceCircuits.circuit,tick=row.nextTick;if(q.sourceRevision!==String(tick))return null;row.nextTick++;return {claim:this.source+':'+tick,state:JSON.stringify(a),outcome:JSON.stringify({kind:'resonance-network-tick',circuitId:'circuit',tick,topologyRevision:'r1',grants:[{id:'shrine-device',delivered:5},{id:'remote',delivered:0}],disconnected:[{id:'remote'}],deliveryAuthorized:false})};}};
let obs,physical=false,policy=false,lease=true;
const identity=knownLifecycle.create(worldKey,'warrior',[2,0,0]).identity,other=knownLifecycle.create(worldKey,'guardian',[3,0,0]).identity;
const options={ports:{base:{scope,initialState:JSON.stringify(initial),readContext:()=>({...scope,actorId,mode:'survival',active:true,writable:true}),canInitialize:()=>true,validateState:r=>!!JSON.parse(r).resonanceCircuits},lease:()=>lease,verifyAllWriters:()=>true,routes:[],health:{authorizeReserve:()=>true,authorizeClear:()=>true},adventure:{authorize:()=>true,route:()=>null,headroom:()=>true},divinity:{authorize:()=>true,headroom:()=>true,owner:{}}},networkRoute,circuitId:'circuit',generatorId:'heat',ancients:{scope,actorId,worldKey,readObservation:()=>obs,verifyObservation:()=>true,verifyDelivery:()=>true,verifyRemoval:()=>true},verifyPhysicalDelivery:f=>physical&&f.device.id==='shrine-device',verifyCreatorPolicy:f=>policy&&f.grant.delivered===5};
const mount=createGuardedGameplayHost(composeCommittedAncientsEnergy(options)),host=mount.host;
let raw=gameplayTransition(undefined,{kind:'initialize'},host).next;assert.ok(raw);
let serial=0;
const state=()=>JSON.parse(JSON.parse(raw).state),anc=()=>codec.decode(state().ancientsEncoded,ps);
function request(source,sourceRevision,evidence=''){return {actorId,source,sourceRevision,attemptId:'a'+(++serial),expectedRevision:JSON.parse(raw).revision,evidence};}
function apply(q,ok){const r=gameplayTransition(raw,{kind:'commit',request:q},host);assert.equal(r.result.ok,ok);if(ok){assert.ok(r.next);raw=r.next;}else assert.equal(r.next,undefined);return r;}
function shrine(kind,who,delivery,ok,extra={}){const q=request('ancients:'+kind,'v'+serial);obs={...scope,...ps,identity:who,kind,attemptId:q.attemptId,sourceRevision:q.sourceRevision,shrineRevision:anc().records.find(x=>x.identity===who)?.revision??0,physicalVisit:true,naturalObservation:true,connected:true,powered:true,slotRevision:anc().blessings.revision,slot:0,delivery,...extra};return apply(q,ok);}
const d={deliveryAuthorized:true,receiptRevision:1,circuitId:'circuit',deviceId:'shrine-device',tick:0,topologyRevision:'r1'};
shrine('discover',identity,d,true);shrine('connection',identity,d,false);
const first=apply(request('resonance:network:circuit','0'),true);assert.equal(JSON.parse(first.result.receipt.outcome).deliveryAuthorized,false);assert.deepEqual(JSON.parse(first.result.receipt.outcome).allocationScope,scope);
d.receiptRevision=first.result.receipt.revision;
shrine('connection',identity,d,false);physical=true;shrine('connection',identity,d,false);policy=true;
shrine('connection',identity,{...d,receiptRevision:1},false);shrine('connection',identity,{...d,deviceId:'remote'},false);shrine('connection',identity,{...d,topologyRevision:'wrong'},false);
shrine('connection',identity,d,true);assert.equal(anc().records[0].powered,true);
shrine('discover',other,d,true);shrine('connection',other,d,false);
shrine('select',identity,d,true);assert.equal(anc().blessings.slots[0].shrineIdentity,identity);
const second=apply(request('resonance:network:circuit','1'),true);
shrine('connection',identity,d,true,{connected:false,powered:false});shrine('connection',identity,d,false);
const fresh={...d,tick:1,receiptRevision:second.result.receipt.revision};
shrine('connection',identity,fresh,true);shrine('destroy',identity,fresh,true);assert.equal(anc().records.find(r=>r.identity===identity).destroyed,true);
shrine('connection',identity,fresh,false);shrine('discover',identity,fresh,false);assert.equal(anc().blessings.slots[0].shrineIdentity,identity);
const pending=request('health:event','h0'),reserve=request('health:reserve','h0');pending.expectedRevision=reserve.expectedRevision+1;
reserve.evidence=JSON.stringify({version:1,kind:'damage',request:pending});apply(reserve,true);apply(request('resonance:network:circuit','2'),false);assert.equal(state().resonanceCircuits.circuit.nextTick,2);
lease=false;apply(request('resonance:network:circuit','2'),false);
