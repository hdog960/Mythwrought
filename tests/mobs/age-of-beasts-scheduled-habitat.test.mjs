import test from 'node:test';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {BLOCK} from '../../src/voxel.mjs';
import {Pack2LiveWorld} from '../../src/pack2-world.mjs';
import {FourRegionWorld,fourRegionProfile,M8_MOUNTAIN_GENERATOR} from '../../src/manual-biomes/profile-world.mjs';
import {v6BiomeAt} from '../../src/manual-biomes/v6-balanced-biomes.mjs';
import {runtimeSectionForY} from '../../src/world-height.mjs';
import {createExpansionOwnerView} from '../../src/mobs/age-of-beasts/owner-view.mjs';
import {createExpansionWorldQuery} from '../../src/mobs/age-of-beasts/physical-query.mjs';
import {createBeastEngineFixture} from '../../src/mobs/age-of-beasts/engine-fixture.mjs';
import {completeBeastCandidateCatalog} from '../../src/mobs/age-of-beasts/complete-catalog.mjs';
import {scheduledHabitatPoint} from '../../src/mobs/age-of-beasts/scheduled-habitat.mjs';
import {chooseExpansionSpawn} from '../../src/mobs/age-of-beasts/spawn-selection.mjs';
import {expansionSupport} from '../../src/mobs/age-of-beasts/environment-support.mjs';
import {FIXED_STEP} from '../../src/mobs/engine.mjs';
const cat=completeBeastCandidateCatalog();
test('scheduled ceiling and aerial sites retain source and exact support; no dry cavefish or unknown source',()=>{
 const seed=179,world=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,M8_MOUNTAIN_GENERATOR)));
 const before=JSON.stringify(world.save());
 const view=createExpansionOwnerView(world,{hasOwner:()=>true,overlayEpoch:()=>0,observe:([x,y,z])=>({biome:y<=-4?'cave':'alpine',hazard:false,light:.2,dayPhase:'night'})});
 let roofs=0,fish=0;
 for(const x of [-32,0,32])for(const z of [-32,0,32]){
  for(let y=-6;y>=-100;y--)if(world.get(x,y,z)===BLOCK.AIR&&world.get(x,y+1,z)!==BLOCK.AIR){
   const args={x:x+.5,z:z+.5,feet:y,section:runtimeSectionForY(y),serial:1};
   const c=cat.get('ceiling-lurker'),p=scheduledHabitatPoint(view,c,args);
   if(p){assert.ok(expansionSupport(view.query,p,c.record.body,'ceiling'));const r=chooseExpansionSpawn(view,{proposals:[{id:c.record.id,point:p,rarityRoll:0}],observer:[x+8.5,p[1],z+.5],entities:[],homeChunk:'0,0,0'});if(r)roofs++;}
   if(scheduledHabitatPoint(view,cat.get('blind-cavefish'),args))fish++;
   assert.equal(scheduledHabitatPoint({...view,generatedMaterialAt:()=>undefined},c,args),null);
   break;
  }
 }
 console.log('AB37 natural roof admissions',roofs,'natural water proposals',fish);
 assert.ok(roofs>0);assert.equal(fish,0);assert.equal(JSON.stringify(world.save()),before);
});
test('original scheduler surveys real generated surface regions with source-backed expansion births and unchanged world',()=>{
 const seed=179,world=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,M8_MOUNTAIN_GENERATOR))),before=JSON.stringify(world.save());
 const biomeAt=(x,z)=>({mountain:'alpine',enchanted:'forest',snow:'snow',desert:'desert'})[v6BiomeAt(x,z,seed)?.name]??'meadow';
 const view=createExpansionOwnerView(world,{hasOwner:()=>true,overlayEpoch:()=>0,observe:([x,y,z])=>({biome:y<=-4?'cave':biomeAt(x,z),hazard:false,light:.2,dayPhase:'night'})});
 const rows=[];
 for(const [cx,cz] of [[0,0],[32,0],[0,32],[-32,0],[0,-32]]){
  const x=cx*16+8,z=cz*16+8;
  let floor=null;for(let y=19;y>=-3;y--){const id=world.get(x,y,z);if(id!==BLOCK.AIR&&id!==BLOCK.WOOD&&id!==BLOCK.LEAVES){floor=y;break;}}
  if(floor===null||runtimeSectionForY(floor+1)!==0)continue;
  const f=createBeastEngineFixture(view,seed),observer=[x+.5,floor+1,z+.5],births=[],region={cx,cz,section:0,feet:floor+1};
  for(let n=0;n<48;n++){
   const r=f.advanceEcology(.5,observer,[region]);assert.ok(r.evaluated<=6);
   if(r.spawned){const e=f.get(r.spawned);assert.ok(e);if(cat.get(e.species.id)){assert.ok(cat.get(e.species.id).capability.spawnSupport.some(k=>expansionSupport(view.query,e.position,e.species.body,k)));births.push(e.species.id);}}
   assert.ok(f.counts().awake<=8&&f.counts().total<=32);
  }
  rows.push({biome:biomeAt(x,z),births});f.dispose();
 }
 console.log('AB37 generated scheduler',JSON.stringify(rows));
 assert.ok(rows.length>=2);assert.ok(rows.some(r=>r.births.length));assert.equal(JSON.stringify(world.save()),before);assert.equal(world.pack2Snapshot().cells.length,0);
});
test('32 live and eight active mixed engine stress measures full fixed-step workload',()=>{
 const get=(x,y,z)=>y===-3?BLOCK.GRASS:BLOCK.AIR;
 const query=createExpansionWorldQuery({get},{resident:()=>true,revision:()=>1,observe:()=>({biome:'meadow',hazard:false,light:.2,dayPhase:'night'}),extraOverlayBlocked:()=>false});
 const f=createBeastEngineFixture({query,revision:()=>1,materialAt:get,generatedMaterialAt:get});
 for(const [j,id] of ['bison','golden-antelope','werewolf','headless-knight'].entries()){
  const p=[-12+j*7,-2,.5];assert.ok(f.selectAndSpawn({proposals:[{id,point:p,rarityRoll:0}],observer:[p[0],-2,8.5],homeChunk:'0,0,0'}),id);
 }
 for(let i=0;i<4;i++)assert.ok(f.spawnOriginal('cow',[-6+i*4,-2,8.5]));
 for(let i=0;i<24;i++)assert.ok(f.spawnOriginal('cow',[100+i*4,-2,.5],{dormant:true}));
 assert.deepEqual(f.counts(),{total:32,awake:8});
 const times=[];
 for(let i=0;i<180;i++){const start=performance.now();assert.equal(f.advancePopulation(FIXED_STEP),1);times.push(performance.now()-start);assert.deepEqual(f.counts(),{total:32,awake:8});}
 times.sort((a,b)=>a-b);console.log('AB37 eight active 32 live p95Ms',times[170]);f.dispose();
});
