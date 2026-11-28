import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOCK} from '../../src/voxel.mjs';
import {MOUNTAIN_V8_MATERIAL as M,mountainV8Material} from '../../src/manual-biomes/mountain-v8-materials.mjs';
import {createExpansionWorldQuery} from '../../src/mobs/age-of-beasts/physical-query.mjs';
import {createBeastEngineFixture} from '../../src/mobs/age-of-beasts/engine-fixture.mjs';
import {completeBeastCandidateCatalog} from '../../src/mobs/age-of-beasts/complete-catalog.mjs';
import {expansionSupport} from '../../src/mobs/age-of-beasts/environment-support.mjs';
import {shelteredAt} from '../../src/mobs/age-of-beasts/wildlife-activities.mjs';
import {FIXED_STEP} from '../../src/mobs/engine.mjs';
const cat=completeBeastCandidateCatalog();
function fixture(biome,floor,material,roof,blocked=false){
 const get=(x,y,z)=>y===floor?material:y===roof&&(blocked||x<=2)?BLOCK.STONE:BLOCK.AIR;
 const query=createExpansionWorldQuery({get,mobMountainShape:mountainV8Material},{resident:()=>true,revision:()=>1,observe:()=>({biome,hazard:false,light:.2,dayPhase:'night'}),extraOverlayBlocked:()=>false});
 return {query,revision:()=>1,materialAt:get,generatedMaterialAt:get};
}
function spawn(f,id,p){return f.selectAndSpawn({proposals:[{id,point:p,rarityRoll:0}],observer:[p[0]+9,p[1],p[2]],homeChunk:[Math.floor(p[0]/16),Math.floor(p[2]/16),Math.floor(p[1]/16)].join(',')});}
test('three original-engine refuge predators emerge on supported ground before first physical damage',()=>{
 const rows=[];
 for(const [id,biome,floor,mat] of [['dune-serpent','desert',-3,256],['rime-widow','snow',-3,M.snow],['burrowing-horror','cave',-100,BLOCK.STONE]]){
  const c=cat.get(id),p=[.5,floor+1,.5],roof=Math.ceil(p[1]+c.record.body.height),v=fixture(biome,floor,mat,roof),f=createBeastEngineFixture(v);
  const born=spawn(f,id,p);assert.ok(born,id);assert.ok(shelteredAt(v.query,p,c.record.body),id);
  const victim=f.spawnOriginal('cow',[6.5,p[1],.5]);assert.ok(victim,id);const hp=f.get(victim).health;
  assert.equal(f.advancePopulation(FIXED_STEP),1);assert.equal(f.get(born).motionMode,'shelter',id);
  let emerged=false,exposed=false,hit=0;
  f.drainEvents();
  for(let i=0;i<240;i++){
   assert.equal(f.advancePopulation(FIXED_STEP,[{id:born,targetId:victim}]),1);
   const e=f.get(born);assert.ok(expansionSupport(v.query,e.position,c.record.body,'ground'),id);
   if(e.motionMode==='emerge'){emerged=true;assert.equal(f.get(victim).health,hp,id);}
   if(!shelteredAt(v.query,e.position,c.record.body))exposed=true;
   const hits=f.drainEvents().filter(e=>e.type==='hurt'&&e.id===victim);
   if(hits.length){assert.ok(emerged&&exposed,id);assert.equal(hits.length,1);hit=i+1;break;}
  }
  assert.ok(emerged&&exposed&&hit>0,id);assert.equal(f.get(victim).health,hp-c.record.combat.damage,id);
  rows.push({id,hit});f.dispose();
 }
 console.log('AB33 refuge predators '+JSON.stringify(rows));
});
test('a physically continuous roof cannot be bypassed by a fabricated emergence',()=>{
 const id='dune-serpent',c=cat.get(id),p=[.5,-2,.5],v=fixture('desert',-3,256,0,true),f=createBeastEngineFixture(v);
 const born=spawn(f,id,p);assert.ok(born);const target=f.spawnOriginal('cow',[5.5,-2,.5]);assert.ok(target);
 const hp=f.get(target).health;f.advancePopulation(FIXED_STEP);assert.equal(f.get(born).motionMode,'shelter');
 for(let i=0;i<30;i++)assert.equal(f.advancePopulation(FIXED_STEP,[{id:born,targetId:target}]),1);
 assert.deepEqual(f.get(born).position,p);assert.equal(f.get(target).health,hp);
 assert.equal(f.get(born).motionMode,'shelter');f.dispose();
});
test('Crystal Snail and Lantern Beetle crawl through actual original-engine supported habitat without reward effects',()=>{
 const rows=[];
 for(const [id,floor,mat] of [['crystal-snail',-40,BLOCK.CRYSTAL],['lantern-beetle',-50,BLOCK.STONE]]){
  const v=fixture('cave',floor,mat,100),f=createBeastEngineFixture(v),p=[.5,floor+1,.5],c=cat.get(id),born=spawn(f,id,p);assert.ok(born,id);
  let travel=0,previous=p;
  for(let i=0;i<60;i++){assert.equal(f.advancePopulation(FIXED_STEP),1);const e=f.get(born);assert.ok(expansionSupport(v.query,e.position,c.record.body,'ground'),id);travel+=Math.hypot(...e.position.map((n,j)=>n-previous[j]));previous=e.position;}
  assert.ok(travel>.3,id);assert.ok(!f.drainEvents().some(e=>e.type==='hurt'));rows.push({id,travel});f.dispose();
 }
 console.log('AB33 cave crawlers '+JSON.stringify(rows));
});
