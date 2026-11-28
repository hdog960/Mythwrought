import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOCK} from '../../src/voxel.mjs';
import {MOUNTAIN_V8_MATERIAL as M,mountainV8Material} from '../../src/manual-biomes/mountain-v8-materials.mjs';
import {createExpansionWorldQuery} from '../../src/mobs/age-of-beasts/physical-query.mjs';
import {createBeastEngineFixture} from '../../src/mobs/age-of-beasts/engine-fixture.mjs';
import {completeBeastCandidateCatalog} from '../../src/mobs/age-of-beasts/complete-catalog.mjs';
import {readExpansionHabitatFacts} from '../../src/mobs/age-of-beasts/habitat-facts.mjs';
import {shelteredAt} from '../../src/mobs/age-of-beasts/wildlife-activities.mjs';
import {FIXED_STEP} from '../../src/mobs/engine.mjs';
const cat=completeBeastCandidateCatalog();
function fixture(get,biome,revision=()=>1,light=.8,shape=mountainV8Material){
 const query=createExpansionWorldQuery({get,mobMountainShape:shape},{resident:()=>true,revision,observe:()=>({biome,hazard:false,light,dayPhase:'day'}),extraOverlayBlocked:()=>false});
 return {query,revision,materialAt:get,generatedMaterialAt:get};
}
test('original engine honeybee autonomously contacts two real blooms without reward or terrain edits',()=>{
 let rev=1,second=true;
 const get=(x,y,z)=>y===-3?BLOCK.STONE:y===-2&&z===0&&(x===2||x===4&&second)?M['flower-petal']:BLOCK.AIR;
 const v=fixture(get,'meadow',()=>rev),f=createBeastEngineFixture(v),p=[.5,-1.28,.5];
 const id=f.selectAndSpawn({proposals:[{id:'honeybee',point:p,rarityRoll:0}],observer:[8,-1.28,.5],homeChunk:'0,0,0'});
 assert.ok(id);let visits=[0,0];
 for(let i=0;i<150;i++){
  assert.equal(f.advancePopulation(FIXED_STEP),1);const e=f.get(id);
  assert.equal(v.query.volume(e.position,e.species.body),'clear');
  for(let k=0;k<2;k++)if(Math.hypot(...e.position.map((n,j)=>n-[2.5+2*k,-1.28,.5][j]))<=.18)visits[k]++;
 }
 assert.ok(visits.every(n=>n>=12),JSON.stringify(visits));
 second=false;rev++;
 for(let i=0;i<65;i++)assert.equal(f.advancePopulation(FIXED_STEP),1);
 assert.ok(Math.abs(f.get(id).position[0]-2.5)<.2);assert.equal(get(2,-2,0),M['flower-petal']);
 assert.ok(!f.drainEvents().some(e=>e.type==='hurt'));f.dispose();
});
test('Prismwing sunlit clearing uses physical air and actual ground, rejects covered or dark space',()=>{
 const c=cat.get('prismwing'),p=[.5,-1.25,.5],get=(x,y,z)=>y===-3?BLOCK.STONE:BLOCK.AIR;
 const open=fixture(get,'forest');assert.equal(readExpansionHabitatFacts(open,p,c.capability,c.requirement)['sunlit-clearing'],true);
 const roof=fixture((x,y,z)=>y===-3||y===1?BLOCK.STONE:BLOCK.AIR,'forest');
 assert.equal(readExpansionHabitatFacts(roof,p,c.capability,c.requirement)['sunlit-clearing'],false);
 assert.equal(readExpansionHabitatFacts(fixture(get,'forest',()=>1,.2),p,c.capability,c.requirement)['sunlit-clearing'],false);
});
test('actual original engine Pika selects nearby supported shelter away from threat',()=>{
 const c=cat.get('pika'),p=[.5,11,.5];
 const roofY=Math.ceil(p[1]+c.record.body.height),get=(x,y,z)=>y===10?BLOCK.STONE:x<=-1&&y===roofY?BLOCK.STONE:x===2&&z===2&&y===11?BLOCK.LEAVES:BLOCK.AIR;
 const v=fixture(get,'alpine'),f=createBeastEngineFixture(v);
 const id=f.selectAndSpawn({proposals:[{id:'pika',point:p,rarityRoll:0}],observer:[8,11,.5],homeChunk:'0,0,0'});
 assert.ok(id);const threat=f.spawnOriginal('cow',[3,11,.5]);assert.ok(threat);
 let reached=false;
 for(let i=0;i<90;i++){
  assert.equal(f.advancePopulation(FIXED_STEP,[{id,threatId:threat}]),1);
  const e=f.get(id);assert.equal(v.query.volume(e.position,e.species.body),'clear');
  if(e.motionMode==='shelter'){reached=true;assert.ok(shelteredAt(v.query,e.position,c.record.body));break;}
 }
 assert.ok(reached);assert.ok(f.get(id).position[0]<p[0]);f.dispose();
});
