import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOCK} from '../../src/voxel.mjs';
import {waterCell} from '../../src/block-packs/pack-2/water.mjs';
import {createExpansionWorldQuery} from '../../src/mobs/age-of-beasts/physical-query.mjs';
import {completeBeastCandidateCatalog} from '../../src/mobs/age-of-beasts/complete-catalog.mjs';
import {createDesertActor,stepDesertActor,createForestActor,stepForestActor} from '../../src/mobs/age-of-beasts/plains-execution.mjs';
import {shoreFlight,forestRest} from '../../src/mobs/age-of-beasts/rest-and-shore.mjs';
import {expansionSupport} from '../../src/mobs/age-of-beasts/environment-support.mjs';
import {shallowWade,shelteredAt} from '../../src/mobs/age-of-beasts/wildlife-activities.mjs';
const cat=completeBeastCandidateCatalog();
function fixture(get,biome,water=()=>undefined){
 const query=createExpansionWorldQuery({get,getPack2State:water},{resident:()=>true,revision:()=>1,observe:()=>({biome,hazard:false,light:.8,dayPhase:'day'}),extraOverlayBlocked:()=>false});
 return {query,revision:()=>1,materialAt:get,generatedMaterialAt:get};
}
test('Ibis physically leaves shallow water, crosses clear air and rests on a dry bank',()=>{
 const v=fixture((x,y,z)=>y===-3?BLOCK.STONE:y===-2&&x<2?76:BLOCK.AIR,'desert',(x,y,z)=>y===-2&&x<2?waterCell({level:6}):undefined);
 const c=cat.get('oasis-ibis'),a=createDesertActor(c,[.5,-2,.5],v.query);a.id='ibis';
 assert.ok(shallowWade(v.query,a.position,c.record.body));
 let flying=0,bank=0;
 for(let tick=0;tick<150;tick++){
  const route=shoreFlight(a,v,[],tick);
  if(!route)continue;
  assert.ok(stepDesertActor(a,v.query,{ownerView:v,goal:route.goal,facts:{shoreActivity:route.action}}));
  assert.equal(v.query.volume(a.position,c.record.body),'clear');
  if(a.position[1]>-1.4)flying++;
  if(a.motionMode==='forage'&&a.position[0]>2){assert.ok(expansionSupport(v.query,a.position,c.record.body,'ground'));assert.ok(expansionSupport(v.query,a.position,c.record.body,'air'));bank++;}
 }
 assert.ok(flying>=10&&bank>=10);console.log('AB42 Ibis',flying,bank);
});
test('Sproutling rests under actual supported roof and interrupts rest on threat',()=>{
 const c=cat.get('sproutling'),roof=Math.ceil(c.record.body.height-2);
 const v=fixture((x,y,z)=>y===-3||y===roof?BLOCK.STONE:BLOCK.AIR,'forest');
 const a=createForestActor(c,[.5,-2,.5],v.query);a.id='sproutling';
 assert.ok(shelteredAt(v.query,a.position,c.record.body));let rest=0;
 for(let tick=0;tick<65;tick++){
  const r=forestRest(a,v,[],tick);if(!r)continue;
  assert.ok(stepForestActor(a,v.query,{ownerView:v,goal:r.goal,facts:{forestRest:r.action}}));
  if(a.motionMode==='shelter')rest++;
 }
 assert.ok(rest>=15);assert.equal(forestRest(a,v,[],65,{position:[1,-2,.5]}),null);
});
test('Prismwing physically hovers at rest without pollen transfer and rejects unknown source',()=>{
 const v=fixture(()=>BLOCK.AIR,'forest'),c=cat.get('prismwing'),a=createForestActor(c,[.5,0,.5],v.query);a.id='prismwing';
 let rest=0;
 for(let tick=0;tick<65;tick++){
  const r=forestRest(a,v,[],tick);if(!r)continue;
  const p=[...a.position];assert.ok(stepForestActor(a,v.query,{ownerView:v,goal:r.goal,facts:{forestRest:r.action},commitPollination:()=>{throw Error('unexpected pollen')}}));
  assert.deepEqual(a.position,p);assert.equal(a.motionMode,'hover-rest');rest++;
 }
 assert.ok(rest>=15);assert.equal(forestRest(a,v,[],65,{position:[1,0,.5]}),null);
 const b=createForestActor(c,[.5,0,.5],v.query);b.id='unknown';
 assert.equal(forestRest(b,{...v,materialAt:()=>undefined},[],0),null);
 assert.equal(forestRest(b,{...v,materialAt:()=>undefined},[],35),null);
});
