import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {pickVisibleAuthoredUpperQueue} from '../src/world-height-stream.mjs';
import {runtimeMeshKey,physicalBodyRegions} from '../src/world-height.mjs';
import {veilreachProductionVP} from '../src/veilreach/native-volume-appearance.mjs';
import {veilreachSideFrustum} from '../src/veilreach/native-volume-frustum.mjs';
const raw=JSON.parse(fs.readFileSync(new URL('./fixtures/mason241-b-real-queue-witness-DOT.json',import.meta.url),'utf8').replace(/^\uFEFF/,''));
const item=(x,z,s)=>[runtimeMeshKey(x,z,s),[x,z,s]];
function exactView(i){const v=raw.views[i],eye=[v.seat[0]+.5,v.seat[1]+1.56,v.seat[2]+.5],d=v.target.map((n,i)=>n-eye[i]),yaw=Math.atan2(d[0],d[2]),pitch=Math.atan2(d[1],Math.hypot(d[0],d[2]));const camera=i===1?raw.actual.camera:{eye,forward:[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)],right:[-Math.cos(yaw),0,Math.sin(yaw)],up:[-Math.sin(pitch)*Math.sin(yaw),Math.cos(pitch),-Math.sin(pitch)*Math.cos(yaw)],aspect:1252/595,tan:Math.tan(Math.PI/5)};const player={x:eye[0],z:eye[2],feet:v.seat[1]+.01,onGround:true,vX:0,vZ:0},cx=Math.floor(player.x/16),cz=Math.floor(player.z/16),z=cz+(i===1?-1:1);return {camera,player,outer:item(cx-2,z,0),roof:[item(cx,z,1),item(cx-1,z,1),item(cx+1,z,1)],inner:item(cx,cz,0),body:new Set(physicalBodyRegions(player).map(r=>r.key)),v,cx,cz,z};}
function check(i,{guard='',turn=false,queueOverride}={}){
 const {camera,player,outer,roof,inner,body,v,cx,cz,z}=exactView(i);
 const wanted=new Set([outer,inner,...roof,...roof.map(([, [x,z]])=>item(x,z,0))].map(r=>r[0]));
 const grounds=roof.map(([, [x,z]])=>item(x,z,0));
 // These are explicit scheduling fixtures, not claims of actual GPU uploads; source ownership and camera geometry are exact from the handoff.
 const resident=new Map(grounds.map(([key,[x,z]])=>[key,{x,z,section:0,count:6,waterCount:0}]));
 const world={get(){},edits:new Map(),pack2Cells:new Map(),base:{environmentOasisWaterEntries(){}},pack3Runtime:{entries:()=>[],upperOccupied:k=>(raw.nativeOwnerCounts[k]?.pack3??0)>0},manual14Layer:{entriesInSection:()=>[],upperOccupied:()=>false},pack2WaterSectionEntries:()=>[]};
 for(const [k,[x,z]] of grounds)if(raw.sourceOwners.includes(k)&&raw.nativeOwnerCounts[k]?.base>0)world.edits.set([x*16+1,4,z*16+1].join(','),10);
 for(const r of roof)assert(v.countable.includes(r[0])&&raw.sourceOwners.includes(r[0])&&raw.nativeOwnerCounts[r[0]]?.pack3>0);
 let queue=queueOverride??[outer,...roof],ready=()=>true;
 if(guard==='inner')queue=[inner,...queue];
 if(guard==='owned')world.edits.set([outer[1][0]*16,4,outer[1][1]*16].join(','),10);
 if(guard==='wet')world.pack2WaterSectionEntries=()=>[['water',{id:76}]];
 if(guard==='unknown-water')world.pack2WaterSectionEntries=()=>null;
 if(guard==='unknown-source')world.manual14Layer=null;
 if(guard==='retry')ready=k=>k===outer[0];
 if(guard==='unwanted')for(const r of roof)wanted.delete(r[0]);
 if(guard==='moving')player.vZ=.1;
 if(guard==='no-resident')resident.clear();
 if(guard==='empty-ground')for(const row of resident.values())row.count=0;
 if(guard==='authored-absent')world.pack3Runtime.upperOccupied=()=>false;
 if(guard==='protected-body')body.add(outer[0]);
 if(guard==='natural-only'){world.pack3Runtime.upperOccupied=()=>false;world.base.upperNaturalOccupied=()=>true;}
 const activeCamera=turn?{...camera,forward:camera.forward.map(x=>-x),right:camera.right.map(x=>-x)}:camera; let planes=veilreachSideFrustum(veilreachProductionVP(activeCamera));
 if(guard==='offscreen')planes=[{p:[0,-1,0,0],m:[0,1,0,0]}];
 const hit=pickVisibleAuthoredUpperQueue(world,queue,planes,player,wanted,body,ready,resident,guard==='unknown-camera'?null:activeCamera);
 return {hit,outer,roof,inner,queue,wanted,resident};
}
test('actual opposite Mason241 exterior view pairs have already resident authored ground; near roof gets bounded early service ahead of unrelated outer land',()=>{
 assert.equal(raw.actual.graphics.faults.length,0);
 assert.deepEqual(raw.actual.pending.slice().sort(),['sky:2278,-599,0','sky:2279,-599,0','sky:2280,-599,0']);
 for(let i=0;i<2;i++){const {hit,roof}=check(i);assert.equal(hit,roof[0],`seat ${i} should choose paired near authored upper before an unrelated outer ground`);}
});
test('queue policy protects inner/body/authored/wet/unknown ground, retry-blocked or unknown roofs, and no confirmed nonempty paired ground',()=>{
 for(let i=0;i<2;i++)for(const guard of ['inner','owned','wet','unknown-water','unknown-source','retry','unwanted','moving','no-resident','empty-ground','authored-absent','protected-body','natural-only','offscreen','unknown-camera']){const x=check(i,{guard});assert.equal(x.hit,guard==='inner'?x.inner:x.outer,`${i} ${guard}`);}
});
test('all ready owners are still serviced, same wanted set and no mutation, priority bounded to existing upper shortlist',()=>{
 for(let i=0;i<2;i++){
  const {outer,roof}=exactView(i);let q=[outer,...roof];const order=[];
  while(q.length){const s=check(i,{queueOverride:q});assert(s.queue.includes(s.hit));order.push(s.hit[0]);q=q.filter(x=>x!==s.hit);}
  assert.deepEqual(order, [...roof,outer].map(x=>x[0]));
 }
});

test('an actual camera turn away from either sealed near source cannot use the paired-source fast path',()=>{
 for(let i=0;i<2;i++){const x=check(i,{turn:true});assert.equal(x.hit,x.outer,`turned seat ${i}`);}
});
