import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK} from '../src/voxel.mjs';
import {createMobSourceRevision} from '../src/mobs/source-edit-epoch.mjs';
import {createWorldQuery} from '../src/mobs/world-query.mjs';
import {MobEngine as Original} from '../src/mobs/engine.mjs';
import {BehaviorController as OriginalBehavior} from '../src/mobs/behavior.mjs';
import {MobEngine} from '../src/age-of-integration/continuity-engine.mjs';
import {BehaviorController} from '../src/age-of-integration/continuity-behavior.mjs';
let n=0;const eq=(a,b)=>{n++;assert.deepEqual(a,b);},ok=v=>eq(!!v,true),reject=f=>{n++;assert.throws(f,TypeError);};
const terrain=new VoxelWorld(179);
for(let x=38;x<=44;x++)for(let z=38;z<=42;z++){ok(terrain.set(x,13,z,BLOCK.STONE));for(let y=14;y<=19;y++)ok(terrain.set(x,y,z,x>=42&&y<=18?BLOCK.STONE:BLOCK.AIR));}
const revision=createMobSourceRevision(terrain);
let sourceChecks=0,resident=true;
const query=createWorldQuery(terrain,{resident:()=>resident,revision,observe:p=>{const wall=terrain.get(42,Math.floor(p[1]),Math.floor(p[2]))===BLOCK.STONE;sourceChecks++;return {biome:'alpine',light:.8,dayPhase:'day',hazard:false,climbable:wall,objects:[]};}});
const setup=(Engine,AI)=>{const e=new Engine(query,179),id=e.spawn('mountain-goat',[41.64,14,40.5]);ok(id);eq(query.volume(e.get(id).position,e.get(id).species.body),'clear');return {e,b:new AI(e,query),id};};
const original=setup(Original,OriginalBehavior),control=setup(MobEngine,BehaviorController);let restored=setup(MobEngine,BehaviorController);
let steps=0,restores=0,climbingFrames=0,peak=14;
try{
 for(let i=0;i<48;i++){
  const dt=[.017,.033,.041,.025][i%4],a=original.b.advance(dt),b=control.b.advance(dt),c=restored.b.advance(dt);eq(a,b);eq(a,c);steps+=a;
  eq(control.e.all(),original.e.all());eq(restored.e.all(),original.e.all());eq(control.b.state(control.id),original.b.state(original.id));eq(restored.b.state(restored.id),original.b.state(original.id));
  eq(restored.e.privateCheckpoint(),control.e.privateCheckpoint());eq(restored.b.checkpoint(),control.b.checkpoint());
  const m=restored.e.get(restored.id);eq(query.volume(m.position,m.species.body),'clear');
  if(m.motionMode==='climb'){climbingFrames++;eq(restored.b.state(restored.id),'climb');eq(m.velocity[1],2);}
  peak=Math.max(peak,m.position[1]);
  if([4,11,18,25,32,39].includes(i)){const state=restored.e.privateCheckpoint(),ai=restored.b.checkpoint(),r=JSON.stringify(state),s=JSON.stringify(ai);restored.e.dispose();const e=MobEngine.fromPrivateCheckpoint(query,state,x=>x===r);restored={e,b:BehaviorController.fromCheckpoint(e,query,ai,x=>x===s),id:restored.id};eq(restored.e.privateCheckpoint(),state);eq(restored.b.checkpoint(),ai);restores++;}
 }
 ok(climbingFrames>=20);ok(peak>16);eq(restores,6);
 const engineState=restored.e.privateCheckpoint(),aiState=restored.b.checkpoint(),bytes=JSON.stringify(terrain.save());
 reject(()=>MobEngine.fromPrivateCheckpoint(query,engineState,()=>({})));
 resident=false;eq(query.volume(restored.e.get(restored.id).position,restored.e.get(restored.id).species.body),'unknown');resident=true;
 const before=revision();ok(terrain.set(42,18,40,BLOCK.AIR));ok(revision()>before);
 reject(()=>MobEngine.fromPrivateCheckpoint(query,engineState,()=>true));reject(()=>BehaviorController.fromCheckpoint(restored.e,query,aiState,()=>true));
 ok(terrain.set(42,18,40,BLOCK.STONE));eq(JSON.stringify(terrain.save()),bytes);reject(()=>MobEngine.fromPrivateCheckpoint(query,engineState,()=>true));
 console.log('S71 native original terrain climbing',JSON.stringify({assertions:n,steps,restores,climbingFrames,peak,sourceChecks,staleTerrainDenied:true,originalParity:true}));
}finally{original.e.dispose();control.e.dispose();restored.e.dispose();}
