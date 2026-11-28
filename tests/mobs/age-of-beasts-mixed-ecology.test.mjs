import test from 'node:test';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {BLOCK} from '../../src/voxel.mjs';
import {MOUNTAIN_V8_MATERIAL as M,mountainV8Material} from '../../src/manual-biomes/mountain-v8-materials.mjs';
import {sectionForY} from '../../src/depth.mjs';
import {createExpansionWorldQuery} from '../../src/mobs/age-of-beasts/physical-query.mjs';
import {createBeastEngineFixture} from '../../src/mobs/age-of-beasts/engine-fixture.mjs';
import {FIXED_STEP} from '../../src/mobs/engine.mjs';
import {getSpecies} from '../../src/mobs/species.mjs';
function fixture(biome,material){
 const get=(x,y,z)=>y===-3?material:BLOCK.AIR;
 const query=createExpansionWorldQuery({get,mobMountainShape:mountainV8Material},{resident:()=>true,revision:()=>1,observe:()=>({biome,hazard:false,light:.2,dayPhase:'night'}),extraOverlayBlocked:()=>false});
 return {query,revision:()=>1,materialAt:get,generatedMaterialAt:get};
}
test('original scheduler reconciles full mixed population nearest-first and retires distant wild actors',()=>{
 const v=fixture('meadow',BLOCK.GRASS),f=createBeastEngineFixture(v);
 const far=[];
 for(let n=0;n<8;n++)far.push(f.spawnOriginal('cow',[100+n*4,-2,.5]));
 const close=[];
 for(const [j,id] of ['bison','golden-antelope','werewolf','headless-knight'].entries()){
  const p=[-12+j*7,-2,.5];const born=f.selectAndSpawn({proposals:[{id,point:p,rarityRoll:0}],observer:[p[0],-2,8.5],homeChunk:'0,0,0'});
  assert.ok(born,id);close.push(born);
 }
 for(let n=0;n<20;n++)assert.ok(f.spawnOriginal('cow',[160+n*4,-2,.5]));
 assert.deepEqual(f.counts(),{total:32,awake:8});
 f.advanceEcology(.5,[0,-2,.5],[]);
 assert.ok(far.every(id=>f.get(id).state==='dormant'));
 assert.ok(close.every(id=>['idle','active'].includes(f.get(id).state)));
 assert.deepEqual(f.counts(),{total:32,awake:4});
 const times=[];
 for(let n=0;n<120;n++){const start=performance.now();assert.equal(f.advancePopulation(FIXED_STEP),1);times.push(performance.now()-start);assert.ok(f.counts().awake<=8&&f.counts().total<=32);}
 for(let n=0;n<14;n++)f.advanceEcology(.5,[0,-2,.5],[]);
 assert.ok(far.every(id=>!f.get(id)));assert.equal(f.counts().total,4);
 times.sort((a,b)=>a-b);console.log('AB36 mixed lifecycle p95Ms',times[113]);f.dispose();
});
test('existing ecology scheduler selects regional expansion candidates with six-attempt ceiling',()=>{
 const v=fixture('meadow',BLOCK.GRASS),f=createBeastEngineFixture(v,179),region={cx:0,cz:0,section:sectionForY(-2),feet:-2},births=[];
 for(let n=0;n<100;n++){
  const r=f.advanceEcology(.5,[-5,-2,-5],[region]);assert.ok(r.evaluated<=6);
  if(r.spawned)births.push(f.get(r.spawned).species.id);
  assert.ok(f.counts().awake<=8&&f.counts().total<=32);
 }
 assert.ok(births.some(id=>!getSpecies(id)),'no expansion candidate born');console.log('AB36 original scheduler births',JSON.stringify(births));f.dispose();
});
test('oversized Mammoth ground mounting uses actual body-surface reach, owner identity and walking-only controls',()=>{
 const v=fixture('snow',M.snow),f=createBeastEngineFixture(v),p=[.5,-2,.5];
 const id=f.selectAndSpawn({proposals:[{id:'woolly-mammoth',point:p,rarityRoll:0}],observer:[8,-2,.5],homeChunk:'0,0,0'});assert.ok(id);
 const r=f.get(id).species.body.radius;
 let o={id:'mammoth-owner',position:[p[0]-r-.35,p[1],p[2]],height:1.78,alive:true};
 assert.ok(r+.35>2);assert.equal(f.mount(id,o),false);
 assert.equal(f.tame(id,{...o,position:[p[0]-r-1,p[1],p[2]]}),false);
 assert.ok(f.tame(id,o));assert.equal(f.mount(id,{...o,id:'other'}),false);assert.ok(f.mount(id,o));
 o={...o,position:f.riderPose(o).position};
 assert.equal(f.steerMount(o,[1,0],true),false);assert.ok(f.steerMount(o,[1,0]));
 for(let n=0;n<20;n++){assert.equal(f.advancePopulation(FIXED_STEP),1);const pose=f.riderPose(o);assert.ok(pose);o={...o,position:pose.position};}
 assert.ok(f.get(id).position[0]>p[0]);assert.ok(f.dismount(o));assert.equal(f.riderPose(o),null);
 for(let n=0;n<16;n++)f.advanceEcology(.5,[100,-2,0],[]);
 assert.ok(f.get(id),'tamed animal retired as wild');assert.equal(f.get(id).state,'dormant');f.dispose();
});
