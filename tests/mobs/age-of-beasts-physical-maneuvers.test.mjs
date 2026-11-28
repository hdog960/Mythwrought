import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOCK} from '../../src/voxel.mjs';
import {createExpansionWorldQuery} from '../../src/mobs/age-of-beasts/physical-query.mjs';
import {createBeastEngineFixture} from '../../src/mobs/age-of-beasts/engine-fixture.mjs';
import {completeBeastCandidateCatalog} from '../../src/mobs/age-of-beasts/complete-catalog.mjs';
import {createSnowActor,stepSnowActor,createAlpineActor,stepAlpineActor} from '../../src/mobs/age-of-beasts/plains-execution.mjs';
import {readExpansionHabitatFacts} from '../../src/mobs/age-of-beasts/habitat-facts.mjs';
import {expansionSupport} from '../../src/mobs/age-of-beasts/environment-support.mjs';
import {swoopGoal,leapGoal} from '../../src/mobs/age-of-beasts/physical-maneuvers.mjs';
const cat=completeBeastCandidateCatalog();
function fixture(get,biome){
 const q=createExpansionWorldQuery({get},{resident:()=>true,revision:()=>1,observe:()=>({biome,hazard:false,light:.2,dayPhase:'night'}),extraOverlayBlocked:()=>false});
 return {query:q,revision:()=>1,materialAt:get,generatedMaterialAt:get};
}
test('Blizzard Drake performs physical descending swoop through original movement, blocked corridor rejects maneuver',()=>{
 const v=fixture((x,y,z)=>y===-3?BLOCK.STONE:BLOCK.AIR,'snow'),q=v.query,c=cat.get('blizzard-drake'),p=[.5,2,.5],a=createSnowActor(c,p,q);
 const target={position:[4,-1,.5],alive:true};assert.ok(swoopGoal(a,q,target,1));
 let swoops=0,hits=[];
 for(let i=0;i<20;i++){assert.ok(stepSnowActor(a,q,{target,commitDamage:(v,n,rev,k)=>{hits.push(k);return true;}}));if(a.motionMode==='swoop')swoops++;assert.equal(q.volume(a.position,c.record.body),'clear');}
 assert.ok(swoops>=5);assert.ok(a.position[0]>p[0]+1);assert.ok(a.position[1]<p[1]-1);assert.equal(hits.length,0);
 const blocked=fixture((x,y,z)=>y===-3||x===3&&y>=0&&y<=4?BLOCK.STONE:BLOCK.AIR,'snow');
 assert.equal(swoopGoal(createSnowActor(c,p,blocked.query),blocked.query,target,1),null);
});
test('Cliff Reaver executes original gravity jump to supported local goal and rejects low roof',()=>{
 const v=fixture((x,y,z)=>y===-3?BLOCK.STONE:BLOCK.AIR,'alpine'),q=v.query,c=cat.get('cliff-reaver'),p=[.5,-2,.5],goal=[2.5,-2,.5],a=createAlpineActor(c,p,q);
 assert.ok(leapGoal(a,q,goal,1));let peak=p[1],leap=0;
 for(let i=0;i<45;i++){assert.ok(stepAlpineActor(a,q,{goal}));peak=Math.max(peak,a.position[1]);if(a.motionMode==='leap')leap++;assert.equal(q.volume(a.position,c.record.body),'clear');}
 assert.ok(peak>p[1]+.4);assert.ok(leap>=8);assert.ok(Math.abs(a.position[0]-goal[0])<.15);assert.ok(expansionSupport(q,a.position,c.record.body,'ground'));
 const roof=fixture((x,y,z)=>y===-3||y===0?BLOCK.STONE:BLOCK.AIR,'alpine');
 assert.equal(leapGoal(createAlpineActor(c,p,roof.query),roof.query,goal,1),null);
});
test('Avalanche Beast rocky slope requires actual two distinct supported rock elevations',()=>{
 const c=cat.get('avalanche-beast'),p=[.5,11,.5],get=(x,y,z)=>y<=(x>=3?11:10)?BLOCK.STONE:BLOCK.AIR;
 const v=fixture(get,'alpine'),f=readExpansionHabitatFacts(v,p,c.capability,c.requirement);
 assert.equal(f['rocky-slope'],true);
 const flat=fixture((x,y,z)=>y<=10?BLOCK.STONE:BLOCK.AIR,'alpine');
 assert.equal(readExpansionHabitatFacts(flat,p,c.capability,c.requirement)['rocky-slope'],false);
 assert.equal(readExpansionHabitatFacts({...v,materialAt:(x,y,z)=>x>=3?undefined:get(x,y,z)},p,c.capability,c.requirement)['rocky-slope'],false);
});
