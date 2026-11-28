import test from 'node:test';
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {BLOCK} from '../../src/voxel.mjs';
import {MOUNTAIN_V8_MATERIAL as M,mountainV8Material} from '../../src/manual-biomes/mountain-v8-materials.mjs';
import {createExpansionWorldQuery} from '../../src/mobs/age-of-beasts/physical-query.mjs';
import {createBeastEngineFixture} from '../../src/mobs/age-of-beasts/engine-fixture.mjs';
import {completeBeastCandidateCatalog} from '../../src/mobs/age-of-beasts/complete-catalog.mjs';
import {autonomousEncounterCommands} from '../../src/mobs/age-of-beasts/autonomous-encounters.mjs';
import {FIXED_STEP} from '../../src/mobs/engine.mjs';
const cat=completeBeastCandidateCatalog();
function fixture(biome='meadow',material=BLOCK.GRASS){
 let rev=1,phase='night',wall=false;
 const get=(x,y,z)=>y===-3?material:wall&&x===0&&y>=-2&&y<=2?BLOCK.STONE:BLOCK.AIR;
 const query=createExpansionWorldQuery({get,mobMountainShape:mountainV8Material},{resident:()=>true,revision:()=>rev,observe:()=>({biome,hazard:false,light:phase==='night'?.2:.8,dayPhase:phase}),extraOverlayBlocked:()=>false});
 return {query,revision:()=>rev,materialAt:get,generatedMaterialAt:get,day(){phase='day';rev++},wall(){wall=true;rev++}};
}
function spawn(f,id,p){const born=f.selectAndSpawn({proposals:[{id,point:p,rarityRoll:0}],observer:[p[0],p[1],p[2]+8],homeChunk:'0,0,0'});assert.ok(born,id);return born;}
test('autonomous same-engine Dire Hound pack finds actual cow without external target commands and staggers damage',()=>{
 const v=fixture(),f=createBeastEngineFixture(v),a=spawn(f,'dire-hound',[-1.35,-2,.5]),b=spawn(f,'dire-hound',[1.35,-2,.5]),cow=f.spawnOriginal('cow',[0,-2,.5]);assert.ok(cow);
 f.drainEvents();const hits=[],hp=f.get(cow).health;
 for(let n=1;n<=32;n++){assert.equal(f.advanceAutonomousPopulation(FIXED_STEP),1);const e=f.drainEvents().filter(e=>e.type==='hurt'&&e.id===cow);assert.ok(e.length<=1);if(e.length)hits.push(n);}
 assert.equal(hits.length,2);assert.notEqual(Math.floor(hits[0]/4)%2,Math.floor(hits[1]/4)%2);assert.ok(f.get(cow).health<hp);console.log('AB38 autonomous pack strike ticks',hits);f.dispose();
});
test('automatic selection rejects occluded, dormant, protected, wrong-time prey and honors explicit commands',()=>{
 const v=fixture(),f=createBeastEngineFixture(v),hunter=spawn(f,'werewolf',[-3.5,-2,.5]),cow=f.spawnOriginal('cow',[3.5,-2,.5]);assert.ok(cow);
 const choose=(prev=new Map(),manual=new Map(),protect=()=>false)=>autonomousEncounterCommands(v,cat,f.all(),prev,manual,protect);
 assert.equal(choose().get(hunter)?.targetId,cow);
 assert.equal(choose(new Map(),new Map(),id=>id===cow).has(hunter),false);
 assert.equal(choose(new Map(),new Map([[hunter,{}]])).has(hunter),false);
 assert.ok(f.transition(cow,'dormant'));assert.equal(choose().has(hunter),false);
 assert.ok(f.transition(cow,'idle'));v.wall();assert.equal(choose().has(hunter),false);
 v.day();assert.equal(choose().has(hunter),false);
 f.dispose();
});
test('autonomous golden antelope evades an actual predator and defensive Bison does not attack neutral neighbors',()=>{
 const v=fixture(),f=createBeastEngineFixture(v),hunter=spawn(f,'werewolf',[-3.5,-2,.5]),antelope=spawn(f,'golden-antelope',[.5,-2,.5]),bison=spawn(f,'bison',[12,-2,.5]);
 const cow=f.spawnOriginal('cow',[14,-2,.5]),hp=f.get(cow).health;
 const first=autonomousEncounterCommands(v,cat,f.all());assert.equal(first.get(hunter)?.targetId,antelope);assert.equal(first.get(antelope)?.threatId,hunter);assert.equal(first.has(bison),false);
 for(let n=0;n<18;n++)assert.equal(f.advanceAutonomousPopulation(FIXED_STEP),1);
 assert.ok(f.get(antelope).position[0]>.7);assert.equal(f.get(cow).health,hp);f.dispose();
});
test('stable autonomous Mammoth and Dunewalker herd leader remains local while follower closes distance',()=>{
 for(const [id,biome,mat] of [['woolly-mammoth','snow',M.snow],['dunewalker','desert',BLOCK.STONE]]){
  const v=fixture(biome,mat),f=createBeastEngineFixture(v),a=spawn(f,id,[-3.5,-2,.5]),b=spawn(f,id,[4.5,-2,.5]);
  const start=f.get(a).position;
  for(let n=0;n<45;n++)assert.equal(f.advanceAutonomousPopulation(FIXED_STEP),1);
  assert.deepEqual(f.get(a).position,start,id+' leader moved');assert.ok(f.get(b).position[0]<4.3,id+' follower did not converge');f.dispose();
 }
});
test('autonomous Aurora Wisp physically escapes observed hostile while staying in clear air',()=>{
 const v=fixture('snow',M.snow),f=createBeastEngineFixture(v),wisp=spawn(f,'aurora-wisp',[-1.5,-.5,.5]),hostile=spawn(f,'ice-golem',[2.5,-2,.5]);
 const p=f.get(wisp).position,dist=e=>Math.hypot(...e.position.map((n,i)=>n-f.get(hostile).position[i])),before=dist(f.get(wisp));
 for(let n=0;n<15;n++){assert.equal(f.advanceAutonomousPopulation(FIXED_STEP),1);const e=f.get(wisp);assert.equal(v.query.volume(e.position,e.species.body),'clear');}
 assert.ok(dist(f.get(wisp))>before+.2);assert.notDeepEqual(f.get(wisp).position,p);f.dispose();
});
test('full autonomous mixed eight-active 32-live tick work is bounded and measured',()=>{
 const v=fixture(),f=createBeastEngineFixture(v);
 spawn(f,'dire-hound',[-8,-2,.5]);spawn(f,'werewolf',[8,-2,.5]);spawn(f,'golden-antelope',[0,-2,4.5]);spawn(f,'bison',[0,-2,-4.5]);
 for(let i=0;i<4;i++)assert.ok(f.spawnOriginal('cow',[-6+i*4,-2,9.5]));
 for(let i=0;i<24;i++)assert.ok(f.spawnOriginal('cow',[100+i*4,-2,.5],{dormant:true}));
 assert.deepEqual(f.counts(),{total:32,awake:8});const times=[];
 for(let i=0;i<90;i++){const t=performance.now();assert.equal(f.advanceAutonomousPopulation(FIXED_STEP),1);times.push(performance.now()-t);assert.ok(f.counts().awake<=8&&f.counts().total<=32);}
 times.sort((a,b)=>a-b);console.log('AB38 autonomous8/32 p95Ms',times[85]);f.dispose();
});
