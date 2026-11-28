import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOCK} from '../../src/voxel.mjs';
import {MOUNTAIN_V8_MATERIAL as M,mountainV8Material} from '../../src/manual-biomes/mountain-v8-materials.mjs';
import {createExpansionWorldQuery} from '../../src/mobs/age-of-beasts/physical-query.mjs';
import {createBeastEngineFixture} from '../../src/mobs/age-of-beasts/engine-fixture.mjs';
import {completeBeastCandidateCatalog} from '../../src/mobs/age-of-beasts/complete-catalog.mjs';
import {expansionSupport} from '../../src/mobs/age-of-beasts/environment-support.mjs';
import {FIXED_STEP} from '../../src/mobs/engine.mjs';
const cat=completeBeastCandidateCatalog();
function fixture(biome,get,phase='day'){
 const query=createExpansionWorldQuery({get,mobMountainShape:mountainV8Material},{resident:()=>true,revision:()=>1,observe:()=>({biome,hazard:false,light:phase==='day'?.8:.2,dayPhase:phase}),extraOverlayBlocked:()=>false});
 return {query,revision:()=>1,materialAt:get,generatedMaterialAt:get};
}
function spawn(f,id,p){return f.selectAndSpawn({proposals:[{id,point:p,rarityRoll:0}],observer:[p[0]+8,p[1],p[2]],homeChunk:'0,0,0'});}
test('three autonomous birds fly and return to actual supported ground without assigned goals',()=>{
 const results=[];
 for(const [id,biome,y,get] of [
 ['meadowlark','meadow',-2,(x,y,z)=>y===-3?BLOCK.GRASS:BLOCK.AIR],
 ['ptarmigan','snow',-2,(x,y,z)=>y===-3?M.snow:BLOCK.AIR],
 ['golden-eagle','alpine',11,(x,y,z)=>y===10&&x<=1?BLOCK.STONE:BLOCK.AIR]]){
  const v=fixture(biome,get),f=createBeastEngineFixture(v),p=[.5,y,.5],c=cat.get(id),born=spawn(f,id,p);assert.ok(born,id);
  let air=0,rest=0,returned=false,peak=y;
  for(let i=0;i<120;i++){
   assert.equal(f.advancePopulation(FIXED_STEP),1);const e=f.get(born);
   assert.ok(expansionSupport(v.query,e.position,c.record.body,'air'),id);
   peak=Math.max(peak,e.position[1]);
   if(e.position[1]>y+.3)air++;
   if(['perch','forage'].includes(e.motionMode)){
    assert.ok(expansionSupport(v.query,e.position,c.record.body,'ground'),id);rest++;if(air>0)returned=true;
   }
   assert.ok(Math.hypot(...e.position.map((n,j)=>n-p[j]))<=3,id);
  }
  assert.ok(peak>y+.8&&air>=10&&rest>=10&&returned,id);results.push({id,air,rest,peak});f.dispose();
 }
 console.log('AB32 autonomous birds '+JSON.stringify(results));
});
test('original engine Golden Antelope, Jerboa and Ermine evade observed threats without damage',()=>{
 const rows=[];
 for(const [id,biome,mat] of [['golden-antelope','meadow',BLOCK.GRASS],['jerboa','desert',256],['ermine','snow',BLOCK.STONE]]){
  const v=fixture(biome,(x,y,z)=>y===-3?mat:BLOCK.AIR),f=createBeastEngineFixture(v),p=[.5,-2,.5],c=cat.get(id),born=spawn(f,id,p);assert.ok(born,id);
  const threat=f.spawnOriginal('cow',[3.5,-2,.5]);assert.ok(threat);const hp=f.get(threat).health;
  let peak=-2;
  for(let i=0;i<20;i++){assert.equal(f.advancePopulation(FIXED_STEP,[{id:born,threatId:threat}]),1);const e=f.get(born);assert.equal(v.query.volume(e.position,c.record.body),'clear',id);peak=Math.max(peak,e.position[1]);}
  const e=f.get(born);assert.ok(e.position[0]<p[0]-.7,id);if(id!=='ermine')assert.ok(peak>p[1]+.3,id);
  assert.equal(f.get(threat).health,hp);assert.ok(!f.drainEvents().some(e=>e.type==='hurt'));rows.push({id,position:e.position,peak});f.dispose();
 }
 console.log('AB32 evasion '+JSON.stringify(rows));
});
test('two original-engine Golden Antelope converge to supported herd separation',()=>{
 const v=fixture('meadow',(x,y,z)=>y===-3?BLOCK.GRASS:BLOCK.AIR),f=createBeastEngineFixture(v),a=spawn(f,'golden-antelope',[-3,-2,.5]),b=spawn(f,'golden-antelope',[3,-2,.5]);assert.ok(a&&b);
 const c=cat.get('golden-antelope'),distance=()=>Math.hypot(...f.get(a).position.map((n,i)=>n-f.get(b).position[i]));
 for(let i=0;i<30;i++){assert.equal(f.advancePopulation(FIXED_STEP),1);assert.ok(distance()>=c.record.body.radius*2-.01);for(const e of f.all())assert.ok(expansionSupport(v.query,e.position,c.record.body,'ground'));}
 assert.ok(distance()<4.5);assert.ok(distance()>=c.record.body.radius*2+.1);f.dispose();
});
