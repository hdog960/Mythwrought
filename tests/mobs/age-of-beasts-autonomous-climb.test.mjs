import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOCK} from '../../src/voxel.mjs';
import {createExpansionWorldQuery} from '../../src/mobs/age-of-beasts/physical-query.mjs';
import {completeBeastCandidateCatalog} from '../../src/mobs/age-of-beasts/complete-catalog.mjs';
import {createCaveActor,stepCaveActor,createAlpineActor,stepAlpineActor,createDesertActor,stepDesertActor} from '../../src/mobs/age-of-beasts/plains-execution.mjs';
import {autonomousClimbGoal,wallDeparture} from '../../src/mobs/age-of-beasts/physical-maneuvers.mjs';
import {expansionSupport} from '../../src/mobs/age-of-beasts/environment-support.mjs';
import {beastRenderPresentation} from '../../src/mobs/live-render.mjs';
const cat=completeBeastCandidateCatalog();
function fixture(get,biome){
 const query=createExpansionWorldQuery({get},{resident:()=>true,revision:()=>1,observe:()=>({biome,hazard:false,light:.2,dayPhase:'night'}),extraOverlayBlocked:()=>false});
 return {query,revision:()=>1,materialAt:get,generatedMaterialAt:get};
}
test('Ceiling Lurker recovers from actual drop by walking to distant wall and reattaching to roof',()=>{
 const v=fixture((x,y,z)=>x===3||y===-10||y===-5?BLOCK.STONE:BLOCK.AIR,'cave'),q=v.query,c=cat.get('ceiling-lurker'),p=[.5,-5-c.record.body.height,.5],a=createCaveActor(c,p,q);a.id='lurker';
 const target={position:[p[0],-8.7,.5],alive:true},hits=[];let approach=0,climb=0;
 for(let i=0;i<250;i++){
  const before=[...a.position],route=autonomousClimbGoal(a,v,[],i);
  assert.ok(stepCaveActor(a,q,{ownerView:v,target:hits.length?undefined:target,goal:route?.goal,facts:{climbActivity:route?.action},commitDamage:(t,n,rev,k)=>{hits.push(k);return true;}}));
  assert.ok(Math.hypot(...a.position.map((n,j)=>n-before[j]))<.4);
  if(a.action==='wall-approach')approach++;if(a.motionMode==='climb')climb++;
  if(hits.length&&a.dropState===null&&a.motionMode==='ceiling-crawl')break;
 }
 assert.deepEqual(hits,['drop-attack']);assert.ok(approach>=5&&climb>=5);assert.ok(expansionSupport(q,a.position,c.record.body,'ceiling'));console.log('AB43 Lurker',approach,climb);
});
test('Cliff Reaver independently chooses actual attached climb and supported short leap',()=>{
 const c=cat.get('cliff-reaver'),v=fixture((x,y,z)=>x===3||y===-3?BLOCK.STONE:BLOCK.AIR,'alpine'),q=v.query,p=[3-c.record.body.radius,-2,.5],a=createAlpineActor(c,p,q);a.id='reaver';
 let climb=0;
 for(let i=0;i<12;i++){const route=autonomousClimbGoal(a,v,[],i);assert.equal(route?.action,'climb');assert.ok(stepAlpineActor(a,q,{goal:route.goal,facts:{climbActivity:route.action}}));if(a.motionMode==='climb')climb++;}
 assert.equal(climb,12);assert.ok(a.position[1]>p[1]+.5);
 const flat=fixture((x,y,z)=>y===-3?BLOCK.STONE:BLOCK.AIR,'alpine'),b=createAlpineActor(c,[.5,-2,.5],flat.query);b.id='reaver-flat';
 const route=autonomousClimbGoal(b,flat,[],0);assert.equal(route?.action,'leap');let peak=-2;
 for(let i=0;i<45;i++){assert.ok(stepAlpineActor(b,flat.query,{goal:route.goal}));peak=Math.max(peak,b.position[1]);}
 assert.ok(peak>-1.6);assert.ok(expansionSupport(flat.query,b.position,c.record.body,'ground'));
 const unknown=createAlpineActor(c,[.5,-2,.5],flat.query);unknown.id='unknown';assert.equal(autonomousClimbGoal(unknown,{...flat,materialAt:()=>undefined},[],0),null);
});
test('Dune Serpent physical pursuit commits slither mode only on movement, renderer preserves original motion budget',()=>{
 const v=fixture((x,y,z)=>y===-3?256:BLOCK.AIR,'desert'),c=cat.get('dune-serpent'),a=createDesertActor(c,[.5,-2,.5],v.query);
 const target={position:[5,-2,.5],alive:true};const before=[...a.position];
 assert.ok(stepDesertActor(a,v.query,{target,ownerView:v}));assert.equal(a.motionMode,'slither');assert.ok(a.position[0]>before[0]);assert.ok(expansionSupport(v.query,a.position,c.record.body,'ground'));
 const pose=beastRenderPresentation(a);assert.equal(pose.style,11);assert.equal(pose.intent,2);assert.ok(pose.motion>0&&pose.motion<=1);
 assert.equal(beastRenderPresentation({...a,state:'downed'}).intent,0);
 assert.equal(beastRenderPresentation({...a,velocity:[0,0,0]}).intent,0);
});

test('Cliff Reaver departs a real wall using inherited climbing momentum and lands under original gravity',()=>{
 const c=cat.get('cliff-reaver'),v=fixture((x,y,z)=>x===3||y===-3?BLOCK.STONE:BLOCK.AIR,'alpine'),q=v.query,p=[3-c.record.body.radius,-2,.5],a=createAlpineActor(c,p,q);a.id='wall-reaver';
 let airborne=0,landed=false,launch=null,peak=-2;
 for(let i=0;i<90;i++){
  const r=autonomousClimbGoal(a,v,[],i),prior=[...a.position];
  if(r?.action==='wall-release'){launch=[...a.position];assert.equal(a.motionMode,'climb');assert.ok(a.velocity[1]>0);assert.ok(!expansionSupport(q,a.position,c.record.body,'ground'));}
  assert.ok(stepAlpineActor(a,q,{ownerView:v,goal:r?.goal,facts:{climbActivity:r?.action,wallDeparture:r?.departure}}));
  assert.equal(q.volume(a.position,c.record.body),'clear');
  assert.ok(Math.hypot(...a.position.map((n,j)=>n-prior[j]))<.4);
  if(launch){peak=Math.max(peak,a.position[1]);if(a.motionMode==='leap')airborne++;if(a.grounded){landed=true;break;}}
 }
 assert.ok(launch&&landed&&airborne>=8);assert.ok(peak>launch[1]);assert.ok(a.position[0]<launch[0]-1.1);assert.ok(expansionSupport(q,a.position,c.record.body,'ground'));console.log('AB44 wall departure',airborne,peak-launch[1],launch[0]-a.position[0]);
});
test('Cliff Reaver wall departure refuses unknown route and unsupported landing without changing position',()=>{
 const c=cat.get('cliff-reaver'),v=fixture((x,y,z)=>x===3||y===-3?BLOCK.STONE:BLOCK.AIR,'alpine'),q=v.query,p=[3-c.record.body.radius,-2,.5],a=createAlpineActor(c,p,q);a.id='reject';
 for(let i=0;i<16;i++)assert.ok(stepAlpineActor(a,q,{goal:[p[0],a.position[1]+.5,p[2]],facts:{climbActivity:'climb'}}));
 assert.ok(a.position[1]>p[1]+.9);assert.equal(a.motionMode,'climb');
 const before=JSON.stringify(a);
 assert.equal(wallDeparture(a,{...v,materialAt:()=>undefined},[]),null);
 const abyss=fixture((x,y,z)=>x===3?BLOCK.STONE:BLOCK.AIR,'alpine');
 assert.equal(wallDeparture(a,abyss,[]),null);assert.equal(JSON.stringify(a),before);
});
