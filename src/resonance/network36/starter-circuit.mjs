// R0 isolated runnable starter circuit. This owns fixture state, never world state.
// No fuelled source, player motion, live actor or production delivery authority.
// Machine position and energy receipts are committed together inside the isolated circuit.
import {describeGenerator,evaluateGenerator} from '../generation24/index.mjs';
import {toNetwork36Candidate} from '../generation24/network36-integer.mjs';
import {deriveSpatialWirelessAdmission} from './wireless-spatial-admission.mjs';
import {allocateScopedResonance} from './network-allocation.mjs';
import {createDevice} from '../devices48/consumer-v1.mjs';
import {createControl,createControlFrame,stepControlFrame} from '../devices48/controls-v1.mjs';
import {gatedDemand,applyGatedAllocation} from '../devices48/gated-consumer-v1.mjs';
import {ENVIRONMENT_BRIDGE} from '../generation24/environment-bridge.mjs';
import {exportGeneratorOutput} from '../generation24/output-handoff.mjs';
import {physicalCellY} from '../../world-height.mjs';
import {mapNetwork36Candidate} from '../devices48/network36-candidate-v1.mjs';
import {createReceiptLedger,appendReceiptFrame} from '../devices48/receipt-ledger-v1.mjs';
import {auditGrantContinuity} from '../devices48/grant-continuity-admission-v1.mjs';
import {createMotion,commandMotion} from '../devices48/motion-v1.mjs';
import {describeCustomAssembly} from '../devices48/custom-assembly-v1.mjs';
import {createResourceLine,planResourceLine,settleResourceLine} from '../devices48/resource-line-v1.mjs';
import {stepProximitySensor} from '../devices48/proximity-sensor-v1.mjs';
import {stepTimedControl} from '../devices48/timed-control-v1.mjs';
import {canonical,encodeCircuitSnapshot,decodeCircuitSnapshot,restoreResourceLine} from './private-circuit-snapshot.mjs';
const NETWORK_ORIGIN='4a83ff51c838a02858dd9fceae980dd3268a573e';
const RECEIPT='resonance-network36-delivery-circuit-v1';
const nat=n=>Number.isSafeInteger(n)&&n>=0;
function freezeFrame(value){if(value&&typeof value==='object'){for(const child of Object.values(value))freezeFrame(child);Object.freeze(value);}return value;}
const point=a=>Array.isArray(a)&&a.length===3&&a.every(n=>Number.isSafeInteger(n)&&Math.abs(n)<=1000000)&&physicalCellY(a[1]);
const pos=(id,a)=>{if(!point(a))throw Error('invalid physical fixture anchor');return {id,x:a[0],y:a[1],z:a[2],loaded:true}};
const validStore=s=>s&&typeof s.id==='string'&&s.id.length>0&&s.id.length<=64&&point(s.anchor)&&['capacity','charge','inputRate','outputRate'].every(k=>nat(s[k]))&&s.charge<=s.capacity;
export function createStarterCircuit({seed,generators,lamps,stores=[],machines=[],controls=[],controlLinks=[],resourceLines=[],poweredControls=[],snapshot=null,minNextTick=0,placementIdentity=null}={}){
 if(!nat(seed)||!Array.isArray(generators)||!Array.isArray(lamps)||!Array.isArray(stores)||!Array.isArray(machines)||!Array.isArray(controls)||controls.length>128||!Array.isArray(controlLinks)||controlLinks.length>128||!Array.isArray(resourceLines)||resourceLines.length>8||!Array.isArray(poweredControls)||poweredControls.length>16||generators.length>128||lamps.length+machines.length+2*resourceLines.length+poweredControls.length>16||stores.length>16)throw Error('invalid fixture roster');
 const sources=generators.map(g=>{if(!['hand','crystal','waterwheel','windmill'].includes(g?.model)||!point(g.anchor))throw Error('unsupported or fuelled source');return describeGenerator({...g,seed})});
 const devices=lamps.map(l=>{if(!point(l?.anchor)||!/^[a-z0-9_-]{1,48}$/.test(l.id))throw Error('invalid lamp anchor or id');return createDevice({...l,seed,type:'lamp'})});
 let motions=new Map();
 for(const m of machines){
   if(!point(m?.anchor)||!/^[a-z0-9_-]{1,48}$/.test(m.id)||!['gate','lift','bridge','platform','assembly'].includes(m.kind)||motions.has(m.id))throw Error('invalid machine');
   const assembly=m.kind==='assembly'?describeCustomAssembly(m,seed):null;
   devices.push(createDevice({...m,seed,...(assembly?{type:'assembly',partCount:assembly.partCount}:{type:m.kind==='gate'||m.kind==='bridge'?'gate':'platform'})}));
   motions.set(m.id,createMotion({...m,seed}));
 }
 let batteries=stores.map(s=>{if(!validStore(s))throw Error('invalid storage');return {...s,anchor:[...s.anchor]}});
 let lines=resourceLines.map(c=>createResourceLine(c,seed));
 const lineIds=new Set(),dropIds=new Set();
 for(const l of lines){if(lineIds.has(l.id))throw Error('duplicate resource line');lineIds.add(l.id);for(const d of l.drops){if(dropIds.has(d.id))throw Error('duplicate fixture drop');dropIds.add(d.id);}}
 const resourceEndpoints=resourceLines.flatMap(l=>[pos(l.collector.id,l.collector.anchor),pos(l.processor.id,l.processor.anchor)]);
 const targetIds=new Set(devices.map(d=>d.id));
 const controlIds=new Set(controls.map(c=>c.id));
 const powered=poweredControls.map(c=>{
   if(!c||typeof c.id!=='string'||!/^[a-z0-9][a-z0-9_-]{0,47}$/.test(c.id)||controlIds.has(c.id)||!targetIds.has(c.targetId)||!point(c.anchor)||!['proximity','timed'].includes(c.kind))throw Error('invalid powered control');
   controlIds.add(c.id);
   const d=Object.freeze({...c,anchor:Object.freeze([...c.anchor])});
   // Validate original model parameters even if disconnected at creation.
   if(d.kind==='proximity')stepProximitySensor(null,{worldId:'fixture-'+seed,sensorId:d.id,tick:0,distance:256,observedGrant:0,enterRadius:d.enterRadius,exitRadius:d.exitRadius,stableTicks:d.stableTicks});
   else stepTimedControl(null,{worldId:'fixture-'+seed,controlId:d.id,targetId:d.targetId,tick:0,pressed:false,observedGrant:0,durationTicks:d.durationTicks});
   return d;
 });
 const followTargets=new Set();
 for(const c of powered){
   if(c.motionMode!==undefined&&c.motionMode!=='follow')throw Error('unknown control motion mode');
   if(c.motionMode==='follow'){
     if(!motions.has(c.targetId)||powered.filter(x=>x.targetId===c.targetId).length!==1||controlLinks.some(l=>l.deviceId===c.targetId))throw Error('ambiguous motion control');
     followTargets.add(c.targetId);
   }
 }
 const poweredIds=new Set(powered.map(c=>c.id));
 let poweredHistory=new Map();
 const endpoints=[...powered.map(c=>pos(c.id,c.anchor)),...resourceEndpoints,...sources.map(s=>pos(s.instanceKey,s.anchor)),...devices.map(d=>pos(d.id,d.anchor)),...batteries.map(s=>pos(s.id,s.anchor))];
 const checkPositions=items=>{const ids=new Set(),cells=new Set();for(const p of items){const k=[p.x,p.y,p.z].join(',');if(!point([p.x,p.y,p.z])||p.loaded!==true||ids.has(p.id)||cells.has(k))throw Error('duplicate, unloaded or out-of-height placement');ids.add(p.id);cells.add(k)}};
 checkPositions(endpoints);
 const roster=new Set(sources.map(s=>s.id));if(roster.size!==sources.length)throw Error('duplicate generator identity');
 const controlDescriptors=controls.map(c=>createControl({...c,seed}));
 const links=controlLinks.map(l=>Object.freeze({...l}));
 let controlFrame=controlDescriptors.length?createControlFrame(controlDescriptors,{seed,tick:0}):null;
 if(links.length&&!controlFrame)throw Error('missing controls');
 if(controlFrame)gatedDemand(devices,controlFrame,links);
 let nextTick=0, previous=new Map(),ledger=createReceiptLedger({seed,networkSha:NETWORK_ORIGIN});
 const identity=canonical({sources,devices,machines,batteries,lines,controlDescriptors,links,powered,endpoints,placementIdentity});
 function exactRows(rows,expected,key='id'){
   if(!Array.isArray(rows)||rows.length!==expected.length||new Set(rows.map(r=>r?.[key])).size!==expected.length||expected.some(e=>!rows.some(r=>r?.[key]===e[key])))throw Error('snapshot roster mismatch');
   return new Map(rows.map(r=>[r[key],r]));
 }
 if(snapshot!==null){
   const s=decodeCircuitSnapshot(snapshot,{seed,identity,minNextTick});
   const bank=exactRows(s.stores,batteries),mot=exactRows(s.motions,[...motions.values()]),res=exactRows(s.resources,lines);
   batteries=batteries.map(b=>{const v=bank.get(b.id).charge;if(!nat(v)||v>b.capacity)throw Error('invalid restored charge');return {...b,charge:v};});
   motions=new Map([...motions].map(([id,m])=>{const v=mot.get(id);if(!Number.isFinite(v.position)||v.position<0||v.position>m.travel||![0,1].includes(v.desired))throw Error('invalid restored pose');return [id,Object.freeze({...m,position:v.position,desired:v.desired,tick:s.nextTick,status:'unpowered'})];}));
   lines=lines.map(l=>restoreResourceLine(l,res.get(l.id)));
   const src=exactRows(s.carry,s.nextTick>0?sources.map(x=>({id:x.instanceKey})):[]);
   for(const x of sources)if(s.nextTick>0){
     const v=src.get(x.instanceKey);
     toNetwork36Candidate(evaluateGenerator(x,{}),s.nextTick,v);
     previous.set(x.instanceKey,Object.freeze({...v}));
   }
   if(controlFrame){
     const rows=exactRows(s.levers,controlDescriptors.filter(c=>c.kind==='lever'));
     const fresh=createControlFrame(controlDescriptors,{seed,tick:s.nextTick});
     controlFrame=Object.freeze({...fresh,states:Object.freeze(fresh.states.map(c=>{
       if(c.kind==='lever'){const enabled=rows.get(c.id).enabled;if(typeof enabled!=='boolean')throw Error('invalid saved lever');return Object.freeze({...c,enabled});}
       return c.kind==='button'?Object.freeze({...c,enabled:false,pressedAt:null}):c;
     }))});
   }else exactRows(s.levers,[]);
   nextTick=s.nextTick;
   // Cold restart discards old grants and active sensor/timer output.
   // A held timer must explicitly release before it can activate again.
   if(nextTick>0)for(const c of powered)if(c.kind==='timed'){
     const reset=stepTimedControl(null,{worldId:'fixture-'+seed,controlId:c.id,targetId:c.targetId,tick:nextTick-1,pressed:false,observedGrant:0,durationTicks:c.durationTicks});
     poweredHistory.set(c.id,Object.freeze({...reset,pressed:true}));
   }
 }else if(minNextTick!==0)throw Error('missing required snapshot');
 return Object.freeze({
   pose(){return Object.freeze([...motions.values()]);},
   snapshot(){return encodeCircuitSnapshot({seed,identity,nextTick,stores:batteries.map(b=>({id:b.id,charge:b.charge})),motions:[...motions.values()].map(m=>({id:m.id,position:m.position,desired:m.desired})),carry:[...previous.values()],resources:lines.map(l=>({id:l.id,remaining:l.drops.map(d=>d.id),inputs:l.inputs.map(i=>({id:i.id,units:i.units})),outputUnits:l.outputUnits})),levers:controlFrame?.states.filter(s=>s.kind==='lever').map(s=>({id:s.id,enabled:s.enabled}))??[]});},
   step({tick,channels=[],transmitters=[],observations={},commands={},controlEvents=[],resourceClearance={},poweredInputs={},inactiveEndpoints=[],motionGuard=null,beforeCommit=null}={}){
   if((motionGuard!==null&&typeof motionGuard!=='function')||(beforeCommit!==null&&typeof beforeCommit!=='function'))throw Error('invalid motion transaction hooks');
   if(tick!==nextTick||!nat(tick+1)||!Array.isArray(channels)||!Array.isArray(transmitters)||!observations||typeof observations!=='object'||Array.isArray(observations))throw Error('invalid or stale tick');
   if(Object.keys(observations).some(id=>!roster.has(id)))throw Error('unknown observation');
   if(!commands||typeof commands!=='object'||Array.isArray(commands)||Object.keys(commands).some(id=>!motions.has(id)))throw Error('unknown machine command');
   for(const cmd of Object.values(commands))if(!cmd||![0,1].includes(cmd.desired)||typeof cmd.clearance!=='boolean')throw Error('invalid machine command');
   if(!Array.isArray(controlEvents)||controlEvents.length>128||(!controlFrame&&controlEvents.length))throw Error('invalid control events');
   // Control time is one-based: network tick zero is the first control update.
   const nextControl=controlFrame?stepControlFrame(controlDescriptors,controlFrame,{tick:tick+1,events:controlEvents}):null;
   const manuallyGated=gatedDemand(devices,nextControl??{seed,states:[]},links);
   checkPositions([...endpoints,...channels,...transmitters]);
   if(!Array.isArray(inactiveEndpoints)||inactiveEndpoints.length>endpoints.length||new Set(inactiveEndpoints).size!==inactiveEndpoints.length||inactiveEndpoints.some(id=>!endpoints.some(e=>e.id===id)))throw Error('invalid unavailable endpoints');
   const inactive=new Set(inactiveEndpoints);
   const topology=deriveSpatialWirelessAdmission({channels,transmitters,endpoints:endpoints.filter(e=>!inactive.has(e.id))});
   const attached=new Map(topology.endpoints.map(e=>[e.id,e]));
   const network=id=>attached.get(id)?.network;
   const current=new Map(),generation=[],sourceStatus=[];let disconnectedAvailable=0;
   for(const s of sources){
     const observed=Object.hasOwn(observations,s.id)?observations[s.id]:null;
     const mechanical=s.model==='waterwheel'||s.model==='windmill';
     let e;
     if(observed!==null&&typeof observed==='object'&&Object.hasOwn(observed,'authority')){
       if(observed.authority!==ENVIRONMENT_BRIDGE||observed.verified!==true||observed.observedTick!==tick||observed.instanceKey!==s.instanceKey||!observed.values||typeof observed.values!=='object'||Array.isArray(observed.values))throw Error('invalid source observation');
       const v=observed.values;
       if(mechanical){
         const amount=s.model==='waterwheel'?v.flow:v.wind;
         const present=s.model==='waterwheel'?v.waterPresent:v.exposed;
         if(typeof present!=='boolean'||!Number.isFinite(amount)||amount<0||amount>1)throw Error('invalid normalized mechanical observation');
       }
       const out=exportGeneratorOutput(s,{verified:true,observedTick:tick,values:v},tick);
       e={contract:out.sourceContract,instanceKey:out.instanceKey,availablePerTick:out.availablePerTick,capacityPerTick:out.capacityPerTick,status:out.status,reason:out.reason};
     }else{
       // Only legacy hand/crystal fixture inputs accept bare values. Missing
       // mechanical evidence produces zero, never invented wind or flow.
       if(mechanical&&observed!==null)throw Error('mechanical observation requires tick and source identity');
       if(observed!==null&&(typeof observed!=='object'||Array.isArray(observed)))throw Error('invalid observation values');
       e=evaluateGenerator(s,observed??{});
     }
     const candidate=toNetwork36Candidate(e,tick,previous.get(s.instanceKey)??null);
     current.set(s.instanceKey,candidate.checkpoint);
     const n=network(s.instanceKey);if(n)generation.push({id:s.instanceKey,network:n,available:candidate.output});else disconnectedAvailable+=candidate.output;
     sourceStatus.push({id:s.id,instanceKey:s.instanceKey,model:s.model,level:s.level,tick,network:n??null,generated:candidate.output,capacity:s.capacity,ratedOutput:s.ratedOutput,status:e.status,reason:e.reason,connected:n!=null});
   }
   if(!resourceClearance||typeof resourceClearance!=='object'||Array.isArray(resourceClearance)||Object.keys(resourceClearance).some(id=>!lineIds.has(id)))throw Error('invalid resource clearance');
   for(const c of Object.values(resourceClearance))if(!c||typeof c.collector!=='boolean'||typeof c.processor!=='boolean')throw Error('invalid resource clearance frame');
   const plans=lines.map(l=>planResourceLine(l,tick,Object.hasOwn(resourceClearance,l.id)?resourceClearance[l.id]:{}));
   if(!poweredInputs||typeof poweredInputs!=='object'||Array.isArray(poweredInputs)||Object.keys(poweredInputs).some(id=>!poweredIds.has(id)))throw Error('invalid powered observations');
   const allocate=requests=>allocateScopedResonance({networks:topology.networks.map(n=>n.id),generation,
     devices:requests.filter(d=>network(d.id)&&d.requested>0).map(d=>({id:d.id,network:network(d.id),demand:d.requested,priority:d.priority})),
     stores:batteries.filter(s=>network(s.id)).map(s=>({id:s.id,network:network(s.id),capacity:s.capacity,charge:s.charge,inputRate:s.inputRate,outputRate:s.outputRate}))});
   // Priority 0 is reserved for powered controls; all consumers have priority >=1.
   // Preview is pure on the SAME generation and initial storage, not a second debit.
   const controlRequests=powered.map(c=>({id:c.id,requested:1,priority:0}));
   const preview=powered.length?allocate(controlRequests):null;
   const supplied=new Set(preview?.networks.flatMap(n=>n.enabled)??[]);
   const nextPowered=new Map(),targetEnabled=new Map(),followDesired=new Map();
   for(const c of powered){
     const input=Object.hasOwn(poweredInputs,c.id)?poweredInputs[c.id]:null;
     if(input!==null&&(!input||typeof input!=='object'||Array.isArray(input)||input.tick!==tick))throw Error('stale powered observation');
     if(input!==null&&(c.kind==='proximity'?(!Number.isFinite(input.distance)||input.distance<0||input.distance>256):typeof input.pressed!=='boolean'))throw Error('invalid powered observation');
     const grant=supplied.has(c.id)?1:0,old=poweredHistory.get(c.id)??null;
     let state,active;
     if(c.kind==='proximity'){
       // Unknown distance or unpowered observation cannot preserve a detection.
       const valid=grant===1&&input!==null;
       state=stepProximitySensor(valid&&old?.observedGrant===1?old:null,{worldId:'fixture-'+seed,sensorId:c.id,tick,distance:valid?input.distance:256,observedGrant:grant,enterRadius:c.enterRadius,exitRadius:c.exitRadius,stableTicks:c.stableTicks});
       active=valid&&state.output;
     }else{
       state=stepTimedControl(old,{worldId:'fixture-'+seed,controlId:c.id,targetId:c.targetId,tick,pressed:input?.pressed??old?.pressed??false,observedGrant:grant,durationTicks:c.durationTicks});
       active=input!==null&&state.active;
     }
     // Explicitly linked controls must share a connected network with their target.
     const connected=!!network(c.id)&&network(c.id)===network(c.targetId);
     active=active&&connected;
     if(c.motionMode==='follow'){
       // A known inactive signal commands return; an unknown/unpowered signal
       // is not a command to close. The motor still needs its own real grant.
       const known=connected&&grant===1&&input!==null;
       if(known)followDesired.set(c.targetId,active?1:0);
       targetEnabled.set(c.targetId,known);
     }else targetEnabled.set(c.targetId,(targetEnabled.get(c.targetId)??true)&&active);
     nextPowered.set(c.id,state);
   }
   const gated=gatedDemand(manuallyGated.devices.map(d=>Object.freeze({...d,enabled:d.enabled&&(targetEnabled.get(d.id)??true)})),{seed,states:[]},[]);
   const requests=[...controlRequests,...gated.demand,...plans.flatMap(p=>p.requests)];
   const allocation=allocate(requests);
   const enabled=new Set(allocation.networks.flatMap(n=>n.enabled)),charges=new Map(allocation.networks.flatMap(n=>n.stores.map(s=>[s.id,s.charge])));
   if(powered.some(c=>enabled.has(c.id)!==supplied.has(c.id)))throw Error('control allocation changed after preflight');
   // Receipt generated directly from the actual scoped allocation, not caller claims.
   const batch={contract:'resonance-devices48-batch-v1',seed,tick,entries:requests.map(d=>({deviceId:d.id,demand:d.requested})),demand:requests.reduce((n,d)=>n+d.requested,0)};
   const solution={contract:'resonance-network36-proposal-v1',tick,deviceStates:Object.fromEntries(requests.map(d=>[d.id,enabled.has(d.id)?'active':network(d.id)?'shortage':'disconnected']))};
   const candidate=mapNetwork36Candidate(batch,solution,{expectedTick:tick,expectedSeed:seed,sourceSha:NETWORK_ORIGIN});
   const receipt={contract:RECEIPT,seed,tick,sourceSha:NETWORK_ORIGIN,grants:candidate.candidateGrants.map(g=>({id:g.id,delivered:g.granted}))};
   const nextLedger=appendReceiptFrame(ledger,candidate,receipt,{trustedReceiptContract:RECEIPT});
   const delivered=nextLedger.frames.at(-1);
   if(delivered.total!==allocation.totals.spent)throw Error('receipt conservation mismatch');
   const grants=delivered.grants.map(g=>({id:g.id,granted:g.delivered}));
   const regularIds=new Set(gated.demand.map(d=>d.id));
   const states=applyGatedAllocation(gated,grants.filter(g=>regularIds.has(g.id)),{tick,seed});
   const resourceGrants=new Map(delivered.grants.map(g=>[g.id,g.delivered]));
   const settled=lines.map((l,i)=>settleResourceLine(l,plans[i],resourceGrants));
   const nextMotions=new Map();
   for(const [id,m] of motions){
     const state=states.find(s=>s.id===id);
     const continuous=state.requested>0&&auditGrantContinuity(nextLedger.frames,{deviceId:id,requiredUnits:state.requested}).transitions.at(-1).enabled;
     const cmd=Object.hasOwn(commands,id)?commands[id]:null;
     // Startup/blocked motors reserve energy but never move on an isolated grant.
     const input={seed,tick:tick+1,desired:followTargets.has(id)?(followDesired.get(id)??m.desired):(cmd?.desired??m.desired),allocation:{id,mode:continuous&&state.mode==='running'?'running':'stopped'},clearance:cmd?.clearance===true};
     let motion=commandMotion(m,input);
     if(motionGuard&&motion.position!==m.position&&motionGuard(motion)!==true)motion=commandMotion(m,{...input,clearance:false});
     nextMotions.set(id,motion);
   }
   const consumed=states.reduce((n,s)=>n+(s.mode==='running'?s.granted:0),0)+settled.reduce((n,s)=>n+s.result.energy,0)+powered.reduce((n,c)=>n+(resourceGrants.get(c.id)??0),0);
   if(consumed!==allocation.totals.spent)throw Error('fixture consumption mismatch');
   const updated=batteries.map(s=>({...s,charge:charges.get(s.id)??s.charge}));
   const oldCharge=batteries.reduce((n,s)=>n+s.charge,0),newCharge=updated.reduce((n,s)=>n+s.charge,0);
   if(![oldCharge,newCharge].every(nat)||newCharge!==oldCharge+allocation.totals.charged-allocation.totals.drawn)throw Error('fixture storage imbalance');
   const requested=requests.reduce((n,r)=>n+r.requested,0);
   const metrics=Object.freeze({produced:allocation.totals.produced+disconnectedAvailable,connectedProduction:allocation.totals.produced,used:delivered.total,stored:newCharge,missing:requested-delivered.total,discharged:allocation.totals.drawn,charged:allocation.totals.charged,unused:allocation.totals.unused+disconnectedAvailable});
   if(metrics.produced+metrics.discharged!==metrics.used+metrics.charged+metrics.unused||metrics.missing<0)throw Error('whole circuit energy imbalance');
   const motionEnergy=Object.freeze([...nextMotions].map(([id,m])=>{
     const delivered=states.find(s=>s.id===id).granted,displacement=Math.abs(m.position-motions.get(id).position);
     return Object.freeze({id,delivered,displacement,actuating:displacement>0?delivered:0,reserved:displacement===0?delivered:0,status:m.status});
   }));
   if(sourceStatus.reduce((sum,s)=>sum+s.generated,0)!==metrics.produced)throw Error('source status accounting mismatch');
   const result=freezeFrame({tick,metrics,motionEnergy,sources:sourceStatus,productionBound:false,authoritativeWorldDelivery:false,topology,allocation,states,consumed,disconnectedAvailable,receipt:delivered,resources:Object.freeze(settled.map(s=>s.result)),controls:nextControl?.states??Object.freeze([]),poweredControls:Object.freeze(powered.map(c=>Object.freeze({id:c.id,targetId:c.targetId,kind:c.kind,state:nextPowered.get(c.id),targetEnabled:targetEnabled.get(c.targetId),...(c.motionMode==='follow'?{motionDesired:followDesired.get(c.targetId)??null}:{}),delivered:resourceGrants.get(c.id)??0}))),motions:Object.freeze([...nextMotions.values()]),stores:updated.map(s=>Object.freeze({id:s.id,charge:s.charge}))});
   // Commit only after all validations and conservation checks succeed.
   const nextLines=settled.map(s=>s.next);
   if(beforeCommit)beforeCommit(result);
   batteries=updated;previous=current;ledger=nextLedger;motions=nextMotions;controlFrame=nextControl;poweredHistory=nextPowered;lines=nextLines;nextTick=tick+1;return result;
 }});
}
