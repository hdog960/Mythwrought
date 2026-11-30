import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOCK} from '../../src/voxel.mjs';
import {waterCell} from '../../src/block-packs/pack-2/water.mjs';
import {createExpansionWorldQuery} from '../../src/mobs/age-of-beasts/physical-query.mjs';
import {createBeastEngineFixture} from '../../src/mobs/age-of-beasts/engine-fixture.mjs';
import {completeBeastCandidateCatalog} from '../../src/mobs/age-of-beasts/complete-catalog.mjs';
import {createDesertActor,stepDesertActor,createSnowActor} from '../../src/mobs/age-of-beasts/plains-execution.mjs';
import {autonomousGroundEscape,autonomousWadeGoal} from '../../src/mobs/age-of-beasts/ground-activities.mjs';
import {shallowWade} from '../../src/mobs/age-of-beasts/wildlife-activities.mjs';
import {FIXED_STEP} from '../../src/mobs/engine.mjs';
const cat=completeBeastCandidateCatalog();
function fixture(get,biome,water=()=>undefined){
 const query=createExpansionWorldQuery({get,getPack2State:water},{resident:()=>true,revision:()=>1,observe:()=>({biome,hazard:false,light:.2,dayPhase:'night'}),extraOverlayBlocked:()=>false});
 return {query,revision:()=>1,materialAt:get,generatedMaterialAt:get};
}
test('ground evasion selects a supported alternate direction when direct retreat hits a wall, rejects unknown source',()=>{
 const get=(x,y,z)=>y===-3||x===2&&y>=-2&&y<=1?BLOCK.STONE:BLOCK.AIR;
 const v=fixture(get,'snow'),c=cat.get('ermine'),p=[2-c.record.body.radius-.08,-2,.5],a=createSnowActor(c,p,v.query);a.id='ermine';
 assert.equal(v.query.volume(p,c.record.body),'clear');
 const threat={id:'hostile',position:[p[0]-3,-2,.5]};
 const decision=autonomousGroundEscape(a,v,[],threat);
 assert.ok(decision?.goal);assert.ok(Math.abs(decision.goal[2]-.5)>.3);
 assert.equal(autonomousGroundEscape(a,{...v,materialAt:()=>undefined},[],threat).goal,null);
});
test('autonomous Ibis selects and physically follows shallow supported water, never proposes dry or deep water',()=>{
 const get=(x,y,z)=>y===-3?BLOCK.STONE:y===-2&&x<4?76:BLOCK.AIR;
 const v=fixture(get,'desert',(x,y,z)=>y===-2&&x<4?waterCell({level:6}):undefined),c=cat.get('oasis-ibis');
 const a=createDesertActor(c,[.5,-2,.5],v.query);a.id='ibis';
 const first=[...a.position];let moved=0;
 for(let tick=0;tick<30;tick++){
  const goal=autonomousWadeGoal(a,v,[],tick);assert.ok(goal);assert.ok(stepDesertActor(a,v.query,{ownerView:v,goal}));
  assert.ok(shallowWade(v.query,a.position,c.record.body));if(a.motionMode==='wade')moved++;
 }
 assert.ok(moved>=20);assert.ok(Math.hypot(...a.position.map((n,i)=>n-first[i]))>.25);
 const dry=fixture((x,y,z)=>y===-3?BLOCK.STONE:BLOCK.AIR,'desert');
 assert.equal(autonomousWadeGoal(a,dry,[],0),null);
 const deep=fixture((x,y,z)=>y===-3?BLOCK.STONE:y===-2||y===-1?76:BLOCK.AIR,'desert',()=>waterCell());
 assert.equal(autonomousWadeGoal(a,deep,[],0),null);
});
test('original engine Ermine escapes an explicitly observed creature without penetrating obstructed retreat',()=>{
 const get=(x,y,z)=>y===-3||x===2&&y>=-2&&y<=2?BLOCK.STONE:BLOCK.AIR;
 const v=fixture(get,'snow'),f=createBeastEngineFixture(v);
 const spawn=(id,p)=>f.selectAndSpawn({proposals:[{id,point:p,rarityRoll:0}],observer:[p[0],p[1],p[2]+8],homeChunk:'0,0,0'});
 // Controlled explicit threat uses original engine identity, not a fabricated target.
 const id=spawn('ermine',[.5,-2,.5]);assert.ok(id);
 const hostile=f.spawnOriginal('wolf',[-2.5,-2,.5]);assert.ok(hostile);
 const first=f.get(id).position;
 for(let n=0;n<15;n++){assert.equal(f.advanceAutonomousPopulation(FIXED_STEP,[{id,threatId:hostile}]),1);assert.equal(v.query.volume(f.get(id).position,f.get(id).species.body),'clear');}
 assert.ok(Math.hypot(...f.get(id).position.map((x,i)=>x-first[i]))>.2);f.dispose();
});
