import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOCK} from '../../src/voxel.mjs';
import {MOUNTAIN_V8_MATERIAL as M,mountainV8Material} from '../../src/manual-biomes/mountain-v8-materials.mjs';
import {Pack2LiveWorld} from '../../src/pack2-world.mjs';
import {FourRegionWorld,fourRegionProfile,M8_MOUNTAIN_GENERATOR} from '../../src/manual-biomes/profile-world.mjs';
import {createExpansionOwnerView} from '../../src/mobs/age-of-beasts/owner-view.mjs';
import {createExpansionWorldQuery} from '../../src/mobs/age-of-beasts/physical-query.mjs';
import {createBeastEngineFixture} from '../../src/mobs/age-of-beasts/engine-fixture.mjs';
import {completeBeastCandidateCatalog} from '../../src/mobs/age-of-beasts/complete-catalog.mjs';
import {readExpansionHabitatFacts} from '../../src/mobs/age-of-beasts/habitat-facts.mjs';
import {FIXED_STEP} from '../../src/mobs/engine.mjs';
const cat=completeBeastCandidateCatalog();
function fixture(biome,floor,material,phase=()=> 'night',wall=null){
 const get=(x,y,z)=>y===floor?material:wall?.(x,y,z)?BLOCK.STONE:BLOCK.AIR;
 const q=createExpansionWorldQuery({get,mobMountainShape:mountainV8Material},{resident:()=>true,revision:()=>1,observe:()=>({biome,hazard:false,light:phase()==='night'?.2:.8,dayPhase:phase()}),extraOverlayBlocked:()=>false});
 return {query:q,revision:()=>1,materialAt:get,generatedMaterialAt:get};
}
function spawn(f,id,p){
 return f.selectAndSpawn({proposals:[{id,point:p,rarityRoll:0}],observer:[p[0]+9,p[1],p[2]],homeChunk:[Math.floor(p[0]/16),Math.floor(p[2]/16),Math.floor(p[1]/16)].join(',')});
}
test('six named melee species use original engine pursuit, windup, same-engine damage and cooldown',()=>{
 const rows=[];
 for(const [id,biome,floor,mat] of [['werewolf','meadow',-3,BLOCK.GRASS],['headless-knight','meadow',-3,BLOCK.GRASS],['mummy','desert',-3,BLOCK.STONE],['sand-colossus','desert',-3,BLOCK.STONE],['ice-golem','snow',-3,M.snow],['abyssal-sentinel','cave',-100,BLOCK.STONE]]){
  const v=fixture(biome,floor,mat),f=createBeastEngineFixture(v),p=[.5,floor+1,.5],c=cat.get(id),mob=spawn(f,id,p);assert.ok(mob,id);
  const victim=f.spawnOriginal('cow',[6.5,p[1],.5]);assert.ok(victim,id);
  const hp=f.get(victim).health;let first=0,events=[];
  f.drainEvents();
  for(let tick=1;tick<=240;tick++){
   assert.equal(f.advancePopulation(FIXED_STEP,[{id:mob,targetId:victim}]),1);
   const e=f.get(mob);assert.equal(v.query.volume(e.position,e.species.body),'clear',id);
   const hits=f.drainEvents().filter(e=>e.type==='hurt'&&e.id===victim);events.push(...hits);
   if(hits.length){first=tick;break;}
  }
  assert.ok(first>=Math.ceil(c.record.combat.windup*30),id);
  assert.ok(f.get(mob).position[0]>p[0]+1,id);
  assert.equal(events.length,1,id);assert.equal(events[0].health,Math.max(0,hp-c.record.combat.damage),id);
  for(let i=0;i<Math.floor(c.record.combat.cooldown*30)-1;i++)assert.equal(f.advancePopulation(FIXED_STEP,f.get(victim)?[{id:mob,targetId:victim}]:[]),1);
  assert.equal(f.drainEvents().filter(e=>e.type==='hurt'&&e.id===victim).length,0,id);
  rows.push({id,first,damage:hp-events[0].health});f.dispose();
 }
 console.log('AB31 melee '+JSON.stringify(rows));assert.equal(rows.length,6);
});
test('passive Bison, Dunewalker, Mammoth and Geodeback defend only against an explicitly observed threat',()=>{
 const rows=[];
 for(const [id,biome,floor,mat] of [['bison','meadow',-3,BLOCK.GRASS],['dunewalker','desert',-3,BLOCK.STONE],['woolly-mammoth','snow',-3,M.snow],['geodeback','cave',-100,BLOCK.STONE]]){
  const v=fixture(biome,floor,mat),f=createBeastEngineFixture(v),p=[.5,floor+1,.5],c=cat.get(id),mob=spawn(f,id,p);assert.ok(mob,id);
  const victim=f.spawnOriginal('cow',[.5+c.record.combat.reach*.8,p[1],.5]);assert.ok(victim,id);
  const hp=f.get(victim).health;
  for(let i=0;i<5;i++)assert.equal(f.advancePopulation(FIXED_STEP),1);
  assert.equal(f.get(victim).health,hp,id);f.drainEvents();
  let hits=[];
  for(let i=0;i<Math.ceil(c.record.combat.windup*30)+4;i++){
   assert.equal(f.advancePopulation(FIXED_STEP,[{id:mob,threatId:victim}]),1);
   hits.push(...f.drainEvents().filter(e=>e.type==='hurt'&&e.id===victim));
  }
  assert.equal(hits.length,1,id);assert.equal(hits[0].health,Math.max(0,hp-c.record.combat.damage),id);rows.push(id);f.dispose();
 }
 console.log('AB31 passive defense '+JSON.stringify(rows));
});
test('Sentinel physical chamber gate rejects narrow passage and unknown surrounding source',()=>{
 const c=cat.get('abyssal-sentinel'),p=[.5,-99,.5],v=fixture('cave',-100,BLOCK.STONE);
 assert.equal(readExpansionHabitatFacts(v,p,c.capability,c.requirement)['chamber-clearance'],true);
 const narrow=fixture('cave',-100,BLOCK.STONE,undefined,(x,y,z)=>x===3);
 assert.equal(readExpansionHabitatFacts(narrow,p,c.capability,c.requirement)['chamber-clearance'],false);
 assert.equal(readExpansionHabitatFacts({...v,materialAt:(x,y,z)=>x===3?undefined:v.materialAt(x,y,z)},p,c.capability,c.requirement)['chamber-clearance'],false);
});
test('independent generated deep cave census proposes Sentinel and Geodeback only at actual supported floors',()=>{
 const rows=[];
 for(const seed of [179,42,2026]){
  const world=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,M8_MOUNTAIN_GENERATOR))),before=JSON.stringify(world.save());
  const v=createExpansionOwnerView(world,{hasOwner:()=>true,overlayEpoch:()=>0,observe:([x,y,z])=>({biome:y<=-4?'cave':'meadow',hazard:false,light:.2,dayPhase:'night'})});
  const f=createBeastEngineFixture(v,seed);let floors=0,proposals=0;const admitted=[];
  for(const x of [-48,-16,16,48])for(const z of [-48,-16,16,48]){
   let n=0;for(let y=-80;y>=-180&&n<2;y--){
    if(world.get(x,y,z)!==BLOCK.AIR||world.get(x,y-1,z)===BLOCK.AIR)continue;
    n++;floors++;
    for(const id of ['abyssal-sentinel','geodeback']){
     proposals++;const born=spawn(f,id,[x+.5,y,z+.5]);if(born)admitted.push(id);
    }
   }
  }
  for(let i=0;i<30;i++){assert.equal(f.advancePopulation(FIXED_STEP),1);for(const e of f.all())assert.equal(v.query.volume(e.position,e.species.body),'clear');}
  rows.push({seed,floors,proposals,admitted});f.dispose();
  assert.equal(JSON.stringify(world.save()),before);assert.equal(world.pack2Snapshot().cells.length,0);
 }
 console.log('AB31 deep habitat '+JSON.stringify(rows));assert.ok(rows.every(r=>r.proposals===r.floors*2&&r.admitted.length<=r.proposals));
});
