// Physical, isolated Resonance scene on actual original VoxelWorld/Pack2LiveWorld.
// Owns ONLY private machine objects. Never registers a block, writes a save,
// moves an actor, or mounts a production renderer/collision callback.
import {VoxelWorld,BLOCK,raycast,CHUNK_SIZE} from '../../voxel.mjs';
import {Pack2LiveWorld} from '../../pack2-world.mjs';
import {physicalCellY,runtimeSectionForY} from '../../world-height.mjs';
import {raycastShapes,FULL_CUBE} from '../../voxel-shape-interactions.mjs';
import {inspectBodyFit} from '../../voxel-shape-fit.mjs';
import {describeGenerator} from '../generation24/index.mjs';
import {observeResidentCrystal} from '../generation24/world-observation.mjs';
import {createStarterCircuit} from '../network36/starter-circuit.mjs';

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
 platform:[[.03,.04,.03,.97,.22,.97]]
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
export function createPhysicalCircuitScene({world,isResident,actorBody=null,generators=[],lamps=[],machines=[],channels=[],stores=[]}={}){
 const base=world instanceof Pack2LiveWorld?world.base:world;
 if(!(base instanceof VoxelWorld)||typeof isResident!=='function'||!Number.isSafeInteger(world.seed)||world.seed<0)throw Error('original world and residency required');
 if(![generators,lamps,machines,channels,stores].every(Array.isArray)||generators.length>16||lamps.length+machines.length>16||channels.length>64||stores.length>16)throw Error('scene roster budget');
 const seed=world.seed,actor=actorBounds(actorBody),objects=[],reservations=new Map(),sources=[];
 const clone=o=>Object.freeze({...o,anchor:Object.freeze([...o.anchor])});
 const reserve=(at,key)=>{const k=at.join(',');if(!worldClear(world,at,isResident)||reservations.has(k)||actor&&intersect(actor,bounds(at)))throw Error('occupied, nonresident or unsafe placement');reservations.set(k,key);};
 function add(o,kind,travel=0){
   if(!id(o.id)||!point(o.anchor)||!Object.hasOwn(boxes,kind)||!Number.isFinite(travel)||travel<0||travel>8)throw Error('invalid physical object');
   const a=clone(o),axis=axisFor(kind);
   const swept=new Map();
   for(const b of boxes[kind]){
     const from=shift(b,a.anchor,axis,0),to=shift(b,a.anchor,axis,travel);
     const sweep=from.map((n,i)=>i<3?Math.min(n,to[i]):Math.max(n,to[i]));
     for(const cell of cellsOf(sweep))swept.set(cell.join(','),cell);
   }
   for(const cell of swept.values())reserve(cell,a.id);
   objects.push(Object.freeze({id:a.id,kind,anchor:a.anchor,axis,travel,swept:Object.freeze([...swept.values()].map(c=>Object.freeze(c)))}));
   return a;
 }
 const gs=generators.map(g=>{
   if(!id(g?.id)||!point(g.anchor)||!['hand','crystal'].includes(g.model))throw Error('unsupported physical generator');
   const a=clone(g);
   if(g.model==='hand')add(a,'hand');
   else{
     const k=a.anchor.join(',');
     if(isResident(...a.anchor)!==true||world.get(...a.anchor)!==BLOCK.CRYSTAL||reservations.has(k)||actor&&intersect(actor,bounds(a.anchor)))throw Error('crystal source absent or obstructed');
     reservations.set(k,a.id);sources.push(describeGenerator({...a,seed}));
   }
   return a;
 });
 const ls=lamps.map(l=>add(l,'lamp')),ms=machines.map(m=>add(m,m.kind,m.travel)),ss=stores.map(s=>add(s,'store'));
 const cs=channels.map(c=>{const a=add({id:c.id,anchor:[c.x,c.y,c.z]},'channel');return Object.freeze({id:a.id,x:a.anchor[0],y:a.anchor[1],z:a.anchor[2],loaded:true});});
 const names=new Set([...gs,...ls,...ms,...ss,...cs].map(o=>o.id));
 if(names.size!==gs.length+ls.length+ms.length+ss.length+cs.length)throw Error('duplicate scene object');
 const circuit=createStarterCircuit({seed,generators:gs,lamps:ls,machines:ms,stores:ss});
 let frame=null;
 const byId=new Map(objects.map(o=>[o.id,o]));
 function geometry(){
   const data=new Map();
   for(const o of objects){
     const position=frame?.motions.find(m=>m.id===o.id)?.position??0;
     for(let i=0;i<boxes[o.kind].length;i++){
       const b=shift(boxes[o.kind][i],o.anchor,o.axis,position);
       const state=frame?.states.find(s=>s.id===o.id);
       const powered=state?.mode==='running'||(o.kind==='channel'&&frame?.topology.endpoints.some(e=>e.network&&frame.allocation.networks.some(n=>n.network===e.network&&n.spent>0)));
       const color=i===0?colors.metal:powered?colors.active:state?.mode==='stopped'?colors.low:colors.dark;
       for(const at of cellsOf(b)){
         const k=at.join(',');let entry=data.get(k);
         if(!entry){entry={at,id:o.id,boxes:[],parts:[]};data.set(k,entry);}
         if(entry.id!==o.id)throw Error('physical scene overlap');
         const local=clip(b,at);entry.boxes.push(local);entry.parts.push({b:local.map((v,i)=>v+at[i%3]),color});
       }
     }
   }
   return data;
 }
 return Object.freeze({
   step({tick,operator=false,desired={},actorBody:currentActor=null}={}){
     if(typeof operator!=='boolean'||!desired||typeof desired!=='object'||Array.isArray(desired)||Object.keys(desired).some(k=>!ms.some(m=>m.id===k))||Object.values(desired).some(v=>v!==0&&v!==1))throw Error('invalid physical scene input');
     const body=actorBounds(currentActor),observations=Object.create(null),commands=Object.create(null);
     for(const g of gs){
       if(g.model==='crystal'){const s=sources.find(s=>s.id===g.id);const e=observeResidentCrystal(base,s,tick,isResident);if(e&&world.get(...g.anchor)===BLOCK.CRYSTAL)observations[g.id]=e;}
       else observations[g.id]={operator:operator&&worldClear(world,g.anchor,isResident)};
     }
     for(const m of ms){
       const o=byId.get(m.id);
       const clear=o.swept.every(at=>worldClear(world,at,isResident)&&(!body||!intersect(body,bounds(at))));
       commands[m.id]={desired:Object.hasOwn(desired,m.id)?desired[m.id]:(frame?.motions.find(s=>s.id===m.id)?.desired??0),clearance:clear};
     }
     // A removed/obstructed channel breaks the actual network, not just the picture.
     const connected=cs.filter(c=>worldClear(world,[c.x,c.y,c.z],isResident));
     frame=circuit.step({tick,channels:connected,observations,commands});
     return frame;
   },
   meshSection(cx,cz,section){
     if(![cx,cz,section].every(Number.isSafeInteger))throw Error('invalid section');
     const out=[];
     for(const e of geometry().values()){
       if(Math.floor(e.at[0]/CHUNK_SIZE)!==cx||Math.floor(e.at[2]/CHUNK_SIZE)!==cz||runtimeSectionForY(e.at[1])!==section)continue;
       if(isResident(...e.at)!==true)continue;
       for(const part of e.parts){emitBox(out,part.b,part.color);if(out.length>12000*9)throw Error('scene mesh budget');}
     }
     return new Float32Array(out);
   },
   inspect(eye,direction,limit=6){
     if(!Number.isFinite(limit)||limit<0||limit>6)throw Error('invalid inspection reach');
     const data=geometry();
     const hit=raycastShapes(eye,direction,(x,y,z)=>isResident(x,y,z)!==true?FULL_CUBE:data.get([x,y,z].join(','))??null,limit);
     if(!hit||isResident(...hit.cell)!==true)return null;
     const entry=data.get(hit.cell.join(',')),terrain=raycast(world,eye,direction,limit);
     if(!entry||terrain&&terrain.distance<=hit.distance+1e-8)return null;
     return Object.freeze({id:entry.id,kind:byId.get(entry.id).kind,cell:Object.freeze([...hit.cell]),distance:hit.distance,state:frame?.states.find(s=>s.id===entry.id)??null,motion:frame?.motions.find(s=>s.id===entry.id)??null});
   },
   machineBodyFits(body){const data=geometry();return inspectBodyFit(actorBounds(body),(x,y,z)=>data.get([x,y,z].join(','))??null).fits;},
   productionBound:false
 });
}
