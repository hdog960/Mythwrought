import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOCK} from '../../src/voxel.mjs';
import {createExpansionWorldQuery} from '../../src/mobs/age-of-beasts/physical-query.mjs';
import {completeBeastCandidateCatalog} from '../../src/mobs/age-of-beasts/complete-catalog.mjs';
import {createBeastEngineFixture} from '../../src/mobs/age-of-beasts/engine-fixture.mjs';
import {createAlpineActor,stepAlpineActor} from '../../src/mobs/age-of-beasts/plains-execution.mjs';
import {birdActivity} from '../../src/mobs/age-of-beasts/bird-activities.mjs';
import {expansionSupport} from '../../src/mobs/age-of-beasts/environment-support.mjs';
import {FIXED_STEP} from '../../src/mobs/engine.mjs';
const cat=completeBeastCandidateCatalog();
function fixture(get){
 const query=createExpansionWorldQuery({get},{resident:()=>true,revision:()=>1,observe:()=>({biome:'alpine',hazard:false,light:.8,dayPhase:'day'}),extraOverlayBlocked:()=>false});
 return {query,revision:()=>1,materialAt:get,generatedMaterialAt:get};
}
test('Skyray independently climbs and glides using actual original engine motion with bounded alpine clearance',()=>{
 const v=fixture((x,y,z)=>y===12?BLOCK.STONE:BLOCK.AIR),f=createBeastEngineFixture(v),p=[.5,15,.5],c=cat.get('skyray');
 const id=f.selectAndSpawn({proposals:[{id:'skyray',point:p,rarityRoll:0}],observer:[8.5,15,.5],homeChunk:'0,0,0'});assert.ok(id);
 let climb=0,glide=0,prior=p;
 for(let i=0;i<100;i++){
  assert.equal(f.advanceAutonomousPopulation(FIXED_STEP),1);
  const e=f.get(id);assert.ok(expansionSupport(v.query,e.position,c.record.body,'air'));assert.ok(Math.hypot(...e.position.map((n,j)=>n-p[j]))<=5.2);
  if(e.motionMode==='fly'&&e.position[1]>prior[1]+.01)climb++;
  if(e.motionMode==='glide'&&e.position[1]<prior[1]-.01)glide++;
  prior=e.position;
 }
 assert.ok(climb>=5&&glide>=5);console.log('AB41 Skyray',climb,glide);f.dispose();
});
test('unmounted Griffin performs supported flight and returns to a real landing in isolated original integrator',()=>{
 // Controlled platform does not assert rare natural remote-peak admission.
 const v=fixture((x,y,z)=>y===12?BLOCK.STONE:BLOCK.AIR),c=cat.get('griffin'),p=[.5,13,.5],a=createAlpineActor(c,p,v.query);a.id='griffin';
 let airborne=0,returned=0;
 for(let tick=0;tick<120;tick++){
  const route=birdActivity(a,v,[],tick);assert.ok(route);
  assert.ok(stepAlpineActor(a,v.query,{ownerView:v,goal:route.goal,facts:{birdActivity:route.action}}));
  assert.ok(expansionSupport(v.query,a.position,c.record.body,'air'));
  if(a.position[1]>p[1]+.3)airborne++;
  if(airborne&&a.motionMode==='perch'){assert.ok(expansionSupport(v.query,a.position,c.record.body,'ground'));returned++;}
 }
 assert.ok(airborne>=10&&returned>=10);console.log('AB41 Griffin',airborne,returned);
});
test('Griffin flight activity cannot override legitimate in-range defensive windup or infer unknown landing',()=>{
 const v=fixture((x,y,z)=>y===12?BLOCK.STONE:BLOCK.AIR),c=cat.get('griffin'),p=[.5,13,.5],a=createAlpineActor(c,p,v.query);a.id='griffin';
 const threat={position:[p[0]+1,p[1],p[2]],alive:true};
 assert.equal(birdActivity(a,v,[],0,threat),null);
 let hits=0;
 for(let i=0;i<Math.ceil(c.record.combat.windup*30)+3;i++)assert.ok(stepAlpineActor(a,v.query,{threat,ownerView:v,commitDamage:()=>{hits++;return true;}}));
 assert.equal(hits,1);
 const other=createAlpineActor(c,p,v.query);other.id='other';
 assert.equal(birdActivity(other,{...v,materialAt:()=>undefined},[],0),null);
});
