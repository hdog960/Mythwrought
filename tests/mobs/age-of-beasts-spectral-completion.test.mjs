import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOCK} from '../../src/voxel.mjs';
import {createExpansionWorldQuery} from '../../src/mobs/age-of-beasts/physical-query.mjs';
import {createBeastEngineFixture} from '../../src/mobs/age-of-beasts/engine-fixture.mjs';
import {completeBeastCandidateCatalog} from '../../src/mobs/age-of-beasts/complete-catalog.mjs';
import {createForestActor,stepForestActor} from '../../src/mobs/age-of-beasts/plains-execution.mjs';
import {expansionSupport} from '../../src/mobs/age-of-beasts/environment-support.mjs';
import {shelteredAt} from '../../src/mobs/age-of-beasts/wildlife-activities.mjs';
import {FIXED_STEP} from '../../src/mobs/engine.mjs';
const cat=completeBeastCandidateCatalog();
function fixture(biome,get,phase=()=> 'night'){
 const query=createExpansionWorldQuery({get},{resident:()=>true,revision:()=>1,observe:()=>({biome,hazard:false,light:phase()==='night'?.2:.8,dayPhase:phase()}),extraOverlayBlocked:()=>false});
 return {query,revision:()=>1,materialAt:get,generatedMaterialAt:get};
}
function spawn(f,id,p){return f.selectAndSpawn({proposals:[{id,point:p,rarityRoll:0}],observer:[p[0]+9,p[1],p[2]],homeChunk:'0,0,0'});}
test('shelter sampling covers narrow roof contact interval for actual Rime Widow envelope',()=>{
 const c=cat.get('rime-widow'),p=[.5,-2,.5],v=fixture('snow',(x,y,z)=>y===-3||y===-1?BLOCK.STONE:BLOCK.AIR);
 assert.ok(shelteredAt(v.query,p,c.record.body));
 const open=fixture('snow',(x,y,z)=>y===-3?BLOCK.STONE:BLOCK.AIR);
 assert.equal(shelteredAt(open.query,p,c.record.body),false);
});
test('Mirage Djinn and Dreamweaver independently float through actual air with original engine and bounded home distance',()=>{
 for(const [id,biome] of [['mirage-djinn','desert'],['dreamweaver','forest']]){
  const v=fixture(biome,(x,y,z)=>y===-4?BLOCK.STONE:x===4&&y>=-3&&y<=3?BLOCK.STONE:BLOCK.AIR),f=createBeastEngineFixture(v),p=[.5,-1,.5],c=cat.get(id),born=spawn(f,id,p);assert.ok(born,id);
  let travel=0,prior=p;
  for(let i=0;i<90;i++){
   assert.equal(f.advancePopulation(FIXED_STEP),1);const e=f.get(born);
   assert.ok(expansionSupport(v.query,e.position,c.record.body,'air'),id);
   assert.ok(Math.hypot(...e.position.map((n,j)=>n-p[j]))<=5.1,id);
   travel+=Math.hypot(...e.position.map((n,j)=>n-prior[j]));prior=e.position;
  }
  assert.ok(travel>1,id);assert.ok(!f.drainEvents().some(e=>e.type==='hurt'));f.dispose();
 }
});
test('Pale Reaper stalks at reduced physical pace only during its night gate',()=>{
 let phase='night';
 const v=fixture('snow',(x,y,z)=>y===-3?BLOCK.STONE:BLOCK.AIR,()=>phase),f=createBeastEngineFixture(v),c=cat.get('pale-reaper'),p=[.5,-1,.5],id=spawn(f,c.record.id,p);
 assert.ok(id);const target=f.spawnOriginal('cow',[6.5,-2,.5]);assert.ok(target);const hp=f.get(target).health;
 for(let i=0;i<20;i++){
  const before=f.get(id).position;assert.equal(f.advancePopulation(FIXED_STEP,[{id,targetId:target}]),1);const e=f.get(id);
  assert.equal(e.motionMode,'stalk');assert.ok(expansionSupport(v.query,e.position,c.record.body,'air'));
  assert.ok(Math.hypot(...e.position.map((n,j)=>n-before[j]))<=c.record.movement.speed*.65*FIXED_STEP+.001);
 }
 assert.ok(f.get(id).position[0]>p[0]+1);assert.equal(f.get(target).health,hp);
 phase='day';const before=f.get(id).position;
 for(let i=0;i<30;i++)assert.equal(f.advancePopulation(FIXED_STEP,[{id,targetId:target}]),1);
 assert.deepEqual(f.get(id).position,before);assert.equal(f.get(target).health,hp);f.dispose();
});
test('Glimmerstag independently walks on supported non-grass clearing without gathering or damage',()=>{
 const v=fixture('forest',(x,y,z)=>y===-3?BLOCK.STONE:BLOCK.AIR),f=createBeastEngineFixture(v),p=[.5,-2,.5],c=cat.get('glimmerstag'),id=spawn(f,c.record.id,p);assert.ok(id);
 let distance=0,prior=p;
 for(let i=0;i<60;i++){assert.equal(f.advancePopulation(FIXED_STEP),1);const e=f.get(id);assert.ok(expansionSupport(v.query,e.position,c.record.body,'ground'));distance+=Math.hypot(...e.position.map((n,j)=>n-prior[j]));prior=e.position;}
 assert.ok(distance>.75);assert.ok(!f.drainEvents().some(e=>e.type==='hurt'));f.dispose();
});
test('Nightshade Witch original-engine physical pursuit and guarded damage; Sporebeast isolated physical melee only',()=>{
 const v=fixture('forest',(x,y,z)=>y===-3?BLOCK.STONE:BLOCK.AIR),f=createBeastEngineFixture(v),c=cat.get('nightshade-witch'),p=[.5,-2,.5],id=spawn(f,c.record.id,p);assert.ok(id);
 const target=f.spawnOriginal('cow',[6.5,-2,.5]);assert.ok(target);const hp=f.get(target).health;let hit=0;
 for(let i=0;i<180;i++){assert.equal(f.advancePopulation(FIXED_STEP,[{id,targetId:target}]),1);assert.equal(v.query.volume(f.get(id).position,c.record.body),'clear');if(f.get(target).health<hp){hit=i+1;break;}}
 assert.ok(hit>=Math.ceil(c.record.combat.windup*30));assert.equal(f.get(target).health,hp-c.record.combat.damage);f.dispose();
 // No fabricated mushroom provenance. This uses only the actual regional
 // executor for a controlled body in a forest, not natural admission.
 const s=cat.get('sporebeast'),actor=createForestActor(s,p,v.query),victim={position:[2,-2,.5],alive:true},hits=[];
 for(let i=0;i<Math.ceil(s.record.combat.windup*30)+4;i++)assert.ok(stepForestActor(actor,v.query,{target:victim,commitDamage:(who,amount,rev,kind)=>{hits.push({amount,kind});return true;}}));
 assert.deepEqual(hits,[{amount:s.record.combat.damage,kind:'melee'}]);
});
