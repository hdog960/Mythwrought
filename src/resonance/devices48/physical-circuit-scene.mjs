// Physical, isolated Resonance scene on actual original VoxelWorld/Pack2LiveWorld.
// Owns ONLY private machine objects. Never registers a block, writes a save,
// moves a production actor, or mounts a production renderer/collision callback.
// Optional explicitly authorized isolated rider transaction moves a fixture actor.
import {VoxelWorld,BLOCK,raycast,CHUNK_SIZE} from '../../voxel.mjs';
import {Pack2LiveWorld} from '../../pack2-world.mjs';
import {physicalCellY,runtimeSectionForY,runtimeMeshKey} from '../../world-height.mjs';
import {UPPER_SECTION_BYTES,UPPER_STAGE_BYTES,UPPER_GPU_OWNERS,admitUpperGpuBatch} from '../../world-height-budget.mjs';
import {raycastShapes,FULL_CUBE} from '../../voxel-shape-interactions.mjs';
import {inspectBodyFit} from '../../voxel-shape-fit.mjs';
import {describeGenerator} from '../generation24/index.mjs';
import {observeResidentCrystal} from '../generation24/world-observation.mjs';
import {createStarterCircuit} from '../network36/starter-circuit.mjs';
import {describeCustomAssembly} from './custom-assembly-v1.mjs';
import {createRiderTransaction} from './rider-transaction-v1.mjs';
import {createRiderPhysicsView} from './rider-physics-view.mjs';

const point=a=>Array.isArray(a)&&a.length===3&&a.every(v=>Number.isSafeInteger(v)&&Math.abs(v)<=1000000)&&physicalCellY(a[1]);
const id=s=>typeof s==='string'&&/^[a-z0-9][a-z0-9_-]{0,47}$/.test(s);
const boxes={
 hand:[[.12,0,.12,.88,.28,.88],[.36,.28,.36,.64,.8,.64]],
 lamp:[[.18,0,.18,.82,.14,.82],[.33,.14,.33,.67,.76,.67],[.24,.76,.24,.76,.9,.76]],
 channel:[[.04,.02,.04,.96,.13,.96],[.12,.13,.4,.88,.2,.6]],
 store:[[.08,0,.08,.92,.78,.92],[.24,.78,.24,.76,.94,.76]],
 gate:[[.08,.04,.4,.92,.96,.6]],
 bridge:[[.03,.04,.03,.97,.25,.97]],
 lift:[[.03,.04,.03,.97,.22,.97]],
 platform:[[.03,.04,.03,.97,.22,.97]],
 collector:[[.08,0,.08,.92,.28,.92],[.1,.28,.1,.25,.9,.9],[.75,.28,.1,.9,.9,.9],[.25,.28,.1,.75,.65,.25]],
 processor:[[.08,0,.08,.92,.7,.92],[.23,.7,.23,.77,.91,.77],[.25,.25,.02,.75,.58,.08]],
 proximity:[[.2,0,.2,.8,.24,.8],[.3,.24,.3,.7,.64,.7],[.38,.64,.38,.62,.78,.62]],
 timed:[[.15,0,.15,.85,.3,.85],[.22,.3,.22,.78,.65,.78],[.35,.65,.35,.65,.75,.65]],
 lever:[[.16,0,.16,.84,.18,.84],[.4,.18,.4,.6,.74,.6]],
 button:[[.18,0,.18,.82,.24,.82],[.3,.24,.3,.7,.4,.7]],
 transmitter:[[.1,0,.1,.9,.18,.9],[.4,.18,.4,.6,.72,.6],[.16,.72,.16,.84,.83,.84],[.32,.83,.32,.68,.96,.68]],
 waterwheel:[[.08,0,.08,.92,.18,.92],[.12,.18,.38,.88,.92,.62],[.38,.28,.1,.62,.82,.9]],
 windmill:[[.18,0,.18,.82,.16,.82],[.39,.16,.39,.61,.83,.61],[.05,.55,.43,.95,.72,.57],[.43,.25,.43,.57,.98,.57]]
};
const colors={metal:[.35,.39,.44],dark:[.16,.2,.25],active:[.19,.76,.96],low:[.95,.55,.16]};
const axisFor=k=>k==='bridge'?0:1;
const shift=(b,at,axis,position)=>b.map((n,i)=>n+at[i%3]+(i%3===axis?position:0));
function intersect(a,b){return [0,1,2].every(i=>a[i]<b[i+3]-1e-8&&b[i]<a[i+3]-1e-8)}
function cellsOf(b){
 const out=[];
 for(let x=Math.floor(b[0]);x<Math.ceil(b[3]);x++)
 for(let y=Math.floor(b[1]);y<Math.ceil(b[4]);y++)
 for(let z=Math.floor(b[2]);z<Math.ceil(b[5]);z++)out.push([x,y,z]);
 return out;
}
function clip(b,at){return b.map((v,i)=>i<3?Math.max(v,at[i])-at[i]:Math.min(v,at[i%3]+1)-at[i%3]);}
const bounds=(at)=>[...at,...at.map(n=>n+1)];
function worldClear(world,at,isResident){
 if(!point(at)||isResident(...at)!==true||world.get(...at)!==BLOCK.AIR)return false;
 if(world.pack3Runtime?.get?.(at)||world.manual14Layer?.get?.(at)||world.pack5Layer?.cell?.(at))return false;
 const body=bounds(at);
 if(world.pack3Runtime?.size?.()>0&&!world.pack3Runtime.playerFits(body).fits)return false;
 for(const name of ['manual14Collision','pack5Collision','stagedNonblockCollision'])if(typeof world[name]==='function'&&world[name](body))return false;
 return true;
}
function actorBounds(b){if(b===null)return null;if(!Array.isArray(b)||b.length!==6||!b.every(Number.isFinite)||![0,1,2].every(i=>b[i]<b[i+3]))throw Error('invalid fixture actor body');return [...b];}
const faces=[
 [0,0,[0,4,6,2]],[0,1,[1,3,7,5]],
 [1,0,[4,0,1,5]],[1,1,[2,6,7,3]],
 [2,0,[1,0,2,3]],[2,1,[4,5,7,6]]
];
// Vertex bits: x=1,y=2,z=4. Same original opaque xyz/RGB/uv/material ABI.
function emitBox(out,b,rgb){
 const verts=Array.from({length:8},(_,v)=>[b[v&1?3:0],b[v&2?4:1],b[v&4?5:2]]);
 const uv=[[0,0],[1,0],[1,1],[0,1]];
 for(const [axis,side,indices] of faces){
   const shade=axis===1?(side?1:.56):axis===0?.8:.88;
   for(const i of [0,1,2,0,2,3])out.push(...verts[indices[i]],...rgb.map(n=>n*shade),...uv[i],0);
 }
}
export function createPhysicalCircuitScene({world,isResident,actorBody=null,generators=[],lamps=[],machines=[],channels=[],stores=[],resourceLines=[],poweredControls=[],transmitters=[],manualControls=[],snapshot=null,minNextTick=0}={}){
 const base=world instanceof Pack2LiveWorld?world.base:world;
 if(!(base instanceof VoxelWorld)||typeof isResident!=='function'||!Number.isSafeInteger(world.seed)||world.seed<0)throw Error('original world and residency required');
 if(![generators,lamps,machines,channels,stores,resourceLines,poweredControls,transmitters,manualControls].every(Array.isArray)||manualControls.length>16||transmitters.length>16||generators.length>16||lamps.length+machines.length+2*resourceLines.length+poweredControls.length>16||channels.length>64||stores.length>16)throw Error('scene roster budget');
 const seed=world.seed,actor=actorBounds(actorBody),objects=[],reservations=new Map(),sources=[];
 const clone=o=>Object.freeze({...o,anchor:Object.freeze([...o.anchor])});
 const reserve=(at,key)=>{if(reservations.size>=2048)throw Error('scene reservation budget');const k=at.join(',');if(!worldClear(world,at,isResident)||reservations.has(k)||actor&&intersect(actor,bounds(at)))throw Error('occupied, nonresident or unsafe placement');reservations.set(k,key);};
 function add(o,kind,travel=0){
   if(!id(o.id)||!point(o.anchor)||!(Object.hasOwn(boxes,kind)||kind==='assembly')||!Number.isFinite(travel)||travel<0||travel>8)throw Error('invalid physical object');
   const custom=kind==='assembly'?describeCustomAssembly(o,seed):null;
   const a=clone(custom?{...o,parts:Object.freeze(o.parts.map(p=>Object.freeze({...p,offset:Object.freeze([...p.offset])})))}:o),axis=custom?.axis??axisFor(kind),shapes=custom?.shapes??boxes[kind];
   const swept=new Map();
   for(const b of shapes){
     const from=shift(b,a.anchor,axis,0),to=shift(b,a.anchor,axis,travel);
     const sweep=from.map((n,i)=>i<3?Math.min(n,to[i]):Math.max(n,to[i]));
     for(const cell of cellsOf(sweep))swept.set(cell.join(','),cell);
   }
   for(const cell of swept.values())reserve(cell,a.id);
   objects.push(Object.freeze({id:a.id,kind,anchor:a.anchor,axis,travel,shapes,swept:Object.freeze([...swept.values()].map(c=>Object.freeze(c)))}));
   return a;
 }
 const gs=generators.map(g=>{
   if(!id(g?.id)||!point(g.anchor)||!['hand','crystal','waterwheel','windmill'].includes(g.model))throw Error('unsupported physical generator');
   const a=clone(g);
   if(g.model!=='crystal'){add(a,g.model);sources.push(describeGenerator({...a,seed}));}
   else{
     const k=a.anchor.join(',');
     if(isResident(...a.anchor)!==true||(world.get(...a.anchor)!==BLOCK.CRYSTAL&&!(snapshot!==null&&world.get(...a.anchor)===BLOCK.AIR))||reservations.has(k)||actor&&intersect(actor,bounds(a.anchor)))throw Error('crystal source absent or obstructed');
     reservations.set(k,a.id);sources.push(describeGenerator({...a,seed}));
   }
   return a;
 });
 const ls=lamps.map(l=>add(l,'lamp')),ms=machines.map(m=>add(m,m.kind,m.travel)),ss=stores.map(s=>add(s,'store'));
 const cs=channels.map(c=>{const a=add({id:c.id,anchor:[c.x,c.y,c.z]},'channel');return Object.freeze({id:a.id,x:a.anchor[0],y:a.anchor[1],z:a.anchor[2],loaded:true});});
 const lines=resourceLines.map(l=>{
   if(!l||!id(l.id)||!l.collector||!l.processor||!point(l.collector.anchor)||!point(l.processor.anchor)||l.collector.anchor.reduce((n,v,i)=>n+Math.abs(v-l.processor.anchor[i]),0)!==1)throw Error('physical resource bins must be adjacent');
   return Object.freeze({...l,collector:add(l.collector,'collector'),processor:add(l.processor,'processor')});
 });
 const controls=poweredControls.map(c=>add(c,c.kind));
 const switches=manualControls.map(c=>{
   const target=[...ls,...ms].find(d=>d.id===c?.targetId);
   if(!target||!['lever','button'].includes(c.kind)||!point(c.anchor)||c.anchor.reduce((n,v,i)=>n+Math.abs(v-target.anchor[i]),0)!==1)throw Error('manual switch must adjoin target');
   return add(c,c.kind);
 });
 const controlLinks=switches.map(c=>({controlId:c.id,deviceId:c.targetId}));
 const tx=transmitters.map(t=>{
   if(!t||!Number.isSafeInteger(t.radius)||t.radius<1||t.radius>16)throw Error('invalid physical transmitter radius');
   const a=add(t,'transmitter');return Object.freeze({id:a.id,x:a.anchor[0],y:a.anchor[1],z:a.anchor[2],radius:t.radius,loaded:true});
 });
 const all=[...gs,...ls,...ms,...ss,...cs,...tx,...lines.flatMap(l=>[l.collector,l.processor]),...controls,...switches];
 const names=new Set(all.map(o=>o.id));
 if(names.size!==all.length)throw Error('duplicate scene object');
 const circuit=createStarterCircuit({seed,generators:gs,lamps:ls,machines:ms,stores:ss,resourceLines:lines,poweredControls:controls,controls:switches,controlLinks,snapshot,minNextTick,placementIdentity:{channels:cs,transmitters:tx,switches}});
 let frame=null,geometryCache=null,geometryFrame=undefined,geometryBuilds=0,meshCellVisits=0,stepping=false,physicsView=null;
 const sectionKey=at=>[Math.floor(at[0]/CHUNK_SIZE),Math.floor(at[2]/CHUNK_SIZE),runtimeSectionForY(at[1])].join(',');
 const byId=new Map(objects.map(o=>[o.id,o]));
 function geometry(){
   if(geometryCache&&geometryFrame===frame)return geometryCache;
   const data=new Map(),sections=new Map(),poses=new Map(circuit.pose().map(m=>[m.id,m]));
   const generationById=new Map((frame?.sources??[]).map(s=>[s.id,s]));
   for(const o of objects){
     const motion=poses.get(o.id),position=motion?.position??0,source=generationById.get(o.id);
     for(let i=0;i<o.shapes.length;i++){
       const b=shift(o.shapes[i],o.anchor,o.axis,position);
       const state=frame?.states.find(s=>s.id===o.id);
       const switchOn=frame?.controls.some(s=>s.id===o.id&&s.enabled);
       const grant=frame?.receipt.grants.find(g=>g.id===o.id)?.delivered??0;
       const powered=switchOn||state?.mode==='running'||grant>0||(o.kind==='transmitter'&&frame?.topology.transmitters.some(t=>t.id===o.id&&frame.allocation.networks.some(n=>n.network===t.network&&n.spent>0)))||(o.kind==='store'&&frame?.stores.some(s=>s.id===o.id&&s.charge>0))||(o.kind==='channel'&&frame?.topology.networks.some(n=>n.channels.includes(o.id)&&frame.allocation.networks.some(a=>a.network===n.id&&a.spent>0)));
       const color=motion?(motion.status==='blocked'||motion.status==='unpowered'?colors.low:powered?colors.active:colors.dark):i===0?colors.metal:source?(source.generated>0?(source.connected?colors.active:colors.low):colors.dark):powered?colors.active:state?.mode==='stopped'?colors.low:colors.dark;
       for(const at of cellsOf(b)){
         const k=at.join(',');let entry=data.get(k);
         if(!entry){entry={at,id:o.id,boxes:[],parts:[]};data.set(k,entry);const section=sectionKey(at);if(!sections.has(section))sections.set(section,[]);sections.get(section).push(entry);}
         if(entry.id!==o.id)throw Error('physical scene overlap');
         const local=clip(b,at);entry.boxes.push(local);entry.parts.push({b:local.map((v,i)=>v+at[i%3]),color});
       }
     }
   }
   geometryBuilds++;geometryFrame=frame;geometryCache={data,sections};
   return geometryCache;
 }
 const api=Object.freeze({
   step({tick,operator=false,desired={},actorBody:currentActor=null,timerRay=null,environment={},interaction=null,rider=null}={}){
     if(stepping)throw Error('reentrant physical tick');stepping=true;
     try{
     if(typeof operator!=='boolean'||!desired||typeof desired!=='object'||Array.isArray(desired)||Object.keys(desired).some(k=>!ms.some(m=>m.id===k))||Object.values(desired).some(v=>v!==0&&v!==1))throw Error('invalid physical scene input');
     if(!environment||typeof environment!=='object'||Array.isArray(environment)||Object.keys(environment).some(k=>!gs.some(g=>g.id===k&&['waterwheel','windmill'].includes(g.model))))throw Error('unknown mechanical observation');
     if(rider!==null&&currentActor!==null)throw Error('ambiguous rider body');
     const riderTx=rider===null?null:createRiderTransaction({world,actor:rider.actor,readAuthority:rider.readAuthority,automatic:rider.automatic??false,mechanisms:api.mechanismGeometry(),clearCell:at=>worldClear(world,at,isResident),supportClear:id=>byId.get(id)?.swept.every(at=>worldClear(world,at,isResident))===true,otherClear:(id,body)=>objects.every(o=>o.id===id||o.swept.every(at=>!intersect(body,bounds(at))))});
     const body=riderTx?.body??actorBounds(currentActor),observations=Object.create(null),commands=Object.create(null),inactiveEndpoints=[],resourceClearance=Object.create(null),poweredInputs=Object.create(null);
     const checked=new Map();
     const clearCell=at=>{const k=at.join(',');if(!checked.has(k))checked.set(k,worldClear(world,at,isResident));return checked.get(k);};
     const available=o=>clearCell(o.anchor);
     const center=body?[0,1,2].map(i=>(body[i]+body[i+3])/2):null;
     let pressedId=null,interactionHit=null;
     if(interaction!==null){
       if(!interaction||!['use','release'].includes(interaction.action)||!Array.isArray(interaction.eye)||interaction.eye.length!==3||!interaction.eye.every(Number.isFinite)||!Array.isArray(interaction.direction)||interaction.direction.length!==3||!interaction.direction.every(Number.isFinite))throw Error('invalid physical interaction');
       if(body&&interaction.eye.every((v,i)=>v>=body[i]&&v<=body[i+3]))interactionHit=api.inspect(interaction.eye,interaction.direction,6);
     }
     const controlEvents=[];
     if(interactionHit&&switches.some(c=>c.id===interactionHit.id)){
       if(interactionHit.kind==='lever'&&interaction.action==='use')controlEvents.push({id:interactionHit.id,action:'toggle'});
       if(interactionHit.kind==='button')controlEvents.push({id:interactionHit.id,action:interaction.action==='use'?'press':'release'});
     }
     if(timerRay!==null){
       if(!timerRay||typeof timerRay.pressed!=='boolean'||!Array.isArray(timerRay.eye)||timerRay.eye.length!==3||!timerRay.eye.every(Number.isFinite)||!Array.isArray(timerRay.direction)||timerRay.direction.length!==3||!timerRay.direction.every(Number.isFinite))throw Error('invalid timer interaction');
       if(timerRay.pressed&&body&&timerRay.eye.every((v,i)=>v>=body[i]&&v<=body[i+3])){
         const hit=api.inspect(timerRay.eye,timerRay.direction,6);
         if(hit?.kind==='timed')pressedId=hit.id;
       }
     }
     for(const o of [...ls,...ms,...ss,...controls,...lines.flatMap(l=>[l.collector,l.processor])])if(!available(o))inactiveEndpoints.push(o.id);
     for(const c of switches)if(!available(c)&&!inactiveEndpoints.includes(c.targetId))inactiveEndpoints.push(c.targetId);
     for(const l of lines){
       const collector=available(l.collector),processor=available(l.processor);
       resourceClearance[l.id]={collector:collector&&processor,processor};
     }
     for(const c of controls){
       if(!available(c))continue;
       if(c.kind==='timed'){
         // An absent actor is not a release. A known actor with no press is idle;
         // a pressed ray missing its target cannot manufacture a release either.
         if(body&&(!timerRay||!timerRay.pressed||pressedId!==null))poweredInputs[c.id]={tick,pressed:pressedId===c.id};
         continue;
       }
       if(!center)continue;
       const origin=c.anchor.map(n=>n+.5),delta=center.map((v,i)=>v-origin[i]),distance=Math.hypot(...delta);
       if(distance>256)continue;
       // Terrain occludes detection; the original world ray, not a supplied boolean.
       const blocked=distance>1e-8&&raycast(world,origin,delta,distance);
       if(!blocked)poweredInputs[c.id]={tick,distance};
     }
     for(const g of gs){
       if(g.model==='crystal'){const s=sources.find(s=>s.id===g.id);const e=observeResidentCrystal(base,s,tick,isResident);if(e&&world.get(...g.anchor)===BLOCK.CRYSTAL)observations[g.id]=e;}
       else if(g.model==='hand')observations[g.id]={operator:clearCell(g.anchor)&&(interaction!==null?interaction.action==='use'&&interactionHit?.id===g.id:operator)};
       else if(Object.hasOwn(environment,g.id)&&clearCell(g.anchor)){
         // The envelope is an explicit fixture observation, not a live weather/liquid source.
         observations[g.id]=environment[g.id];
       }
     }
     for(const m of ms){
       const o=byId.get(m.id);
       const clear=o.swept.every(at=>clearCell(at)&&(!body||riderTx?.supportId===m.id||!intersect(body,bounds(at))));
       const prior=circuit.pose().find(s=>s.id===m.id)?.desired??0;
       const use=interactionHit?.id===m.id&&interaction?.action==='use';
       commands[m.id]={desired:use?1-prior:Object.hasOwn(desired,m.id)?desired[m.id]:prior,clearance:clear};
     }
     // A removed/obstructed channel breaks the actual network, not just the picture.
     const connected=cs.filter(c=>clearCell([c.x,c.y,c.z]));
     const activeTransmitters=tx.filter(t=>clearCell([t.x,t.y,t.z]));
     frame=circuit.step({tick,channels:connected,transmitters:activeTransmitters,observations,commands,controlEvents,resourceClearance,poweredInputs,inactiveEndpoints,motionGuard:riderTx?.guard??null,beforeCommit:riderTx?.commit??null});
     return frame;
     }finally{stepping=false;}
   },
   meshSection(cx,cz,section){
     return api.meshBatch([{cx,cz,section}]).batch[0].vertices;
   },
   // Isolated scene-only batch. The shared renderer must combine this with
   // all existing terrain/overlay bytes before any production GPU admission.
   meshBatch(requests){
     if(!Array.isArray(requests)||requests.length>25)throw Error('scene owner budget');
     const seen=new Set(),plans=[];let bytes=0,upperOwners=0;
     for(const req of requests){
       if(!req||![req.cx,req.cz,req.section].every(Number.isSafeInteger))throw Error('invalid section');
       const {cx,cz,section}=req,key=runtimeMeshKey(cx,cz,section);
       if(seen.has(key))throw Error('duplicate scene owner');seen.add(key);
       const parts=[];
       for(const e of geometry().sections.get([cx,cz,section].join(','))??[]){
         meshCellVisits++;
         if(worldClear(world,e.at,isResident))for(const part of e.parts)parts.push(part);
       }
       const n=parts.length*36*36;
       if(n>12000*36||(section>0&&n>UPPER_SECTION_BYTES))throw Error('scene mesh budget');
       bytes+=n;if(section>0&&n>0)upperOwners++;
       if(bytes>UPPER_STAGE_BYTES||upperOwners>UPPER_GPU_OWNERS)throw Error('scene batch budget');
       plans.push({key,cx,cz,section,parts,n});
     }
     // Allocate only after the complete requested batch has passed preflight.
     const batch=plans.map(({key,cx,cz,section,parts,n})=>{
       const out=[];for(const part of parts)emitBox(out,part.b,part.color);
       const vertices=new Float32Array(out);
       if(vertices.byteLength!==n)throw Error('scene vertex accounting mismatch');
       return Object.freeze({key,cx,cz,section,vertices,water:new Float32Array(0)});
     });
     const upper=admitUpperGpuBatch(new Map(),batch);
     return Object.freeze({batch:Object.freeze(batch),bytes,upper:Object.freeze(upper),productionBound:false});
   },
   inspect(eye,direction,limit=6){
     if(!Number.isFinite(limit)||limit<0||limit>6)throw Error('invalid inspection reach');
     const {data}=geometry();
     const hit=raycastShapes(eye,direction,(x,y,z)=>isResident(x,y,z)!==true?FULL_CUBE:data.get([x,y,z].join(','))??null,limit);
     const terrain=raycast(world,eye,direction,limit);
     // The original crystal voxel remains owned by the world, not the scene.
     // Honor the first nonresident/shape hit before exposing source telemetry.
     if(terrain&&(!hit||terrain.distance<hit.distance-1e-8)&&isResident(...terrain.hit)===true&&world.get(...terrain.hit)===BLOCK.CRYSTAL){
       const source=gs.find(g=>g.model==='crystal'&&g.anchor.every((v,i)=>v===terrain.hit[i]));
       if(source)return Object.freeze({id:source.id,kind:'crystal',cell:Object.freeze([...terrain.hit]),distance:terrain.distance,delivered:0,source:frame?.sources.find(s=>s.id===source.id)??null,productionBound:false});
     }
     if(!hit||isResident(...hit.cell)!==true)return null;
     const entry=data.get(hit.cell.join(','));
     if(!entry||!worldClear(world,entry.at,isResident)||terrain&&terrain.distance<=hit.distance+1e-8)return null;
     return Object.freeze({id:entry.id,kind:byId.get(entry.id).kind,cell:Object.freeze([...hit.cell]),distance:hit.distance,source:frame?.sources.find(s=>s.id===entry.id)??null,storage:frame?.stores.find(s=>s.id===entry.id)??null,delivered:frame?.receipt.grants.find(g=>g.id===entry.id)?.delivered??0,resource:frame?.resources.find(r=>lines.some(l=>l.id===r.id&&(l.collector.id===entry.id||l.processor.id===entry.id)))??null,control:frame?.poweredControls.find(c=>c.id===entry.id)??null,state:frame?.states.find(s=>s.id===entry.id)??null,motion:circuit.pose().find(s=>s.id===entry.id)??null});
   },
   // Stable opt-in host for original stepPlayer. No original world callback
   // or global object is mutated; caller serializes physics and circuit ticks.
   movementWorld(){if(!physicsView)physicsView=createRiderPhysicsView(world,api,isResident);return physicsView;},
   snapshot(){if(stepping)throw Error('snapshot during tick');return circuit.snapshot();},
   status(){return frame?.metrics??null;},
   sourceStatus(){return frame?.sources??Object.freeze([]);},
   diagnostics(){return Object.freeze({geometryBuilds,meshCellVisits,cachedCells:geometryCache?.data.size??0,cachedSections:geometryCache?.sections.size??0});},
   mechanismGeometry(){
     // Immutable actual pose and shape data for a future movement-owned commit.
     // This is not a clearance receipt or a player displacement authorization.
     return Object.freeze(objects.filter(o=>o.travel>0).map(o=>{
       const position=circuit.pose().find(m=>m.id===o.id)?.position??0;
       return Object.freeze({id:o.id,kind:o.kind,axis:o.axis,position,tick:frame?.tick??null,boxes:Object.freeze(o.shapes.map(b=>Object.freeze(shift(b,o.anchor,o.axis,position)))),productionBound:false});
     }));
   },
   machineBodyFits(body){const {data}=geometry();return inspectBodyFit(actorBounds(body),(x,y,z)=>data.get([x,y,z].join(','))??null).fits;},
   productionBound:false
 });
 return api;
}
