import test from 'node:test';
import assert from 'node:assert/strict';
import {beastRenderPresentation} from '../../src/mobs/live-render.mjs';
import {BLOCK} from '../../src/voxel.mjs';
import {createExpansionWorldQuery} from '../../src/mobs/age-of-beasts/physical-query.mjs';
import {createBeastEngineFixture} from '../../src/mobs/age-of-beasts/engine-fixture.mjs';
import {FIXED_STEP} from '../../src/mobs/engine.mjs';
test('committed Scarefiend disguise and awakening map to different render poses',()=>{
 const get=(x,y,z)=>y===-3?BLOCK.GRASS:BLOCK.AIR;
 const query=createExpansionWorldQuery({get},{resident:()=>true,revision:()=>1,observe:()=>({biome:'meadow',hazard:false,light:.2,dayPhase:'night'}),extraOverlayBlocked:()=>false});
 const f=createBeastEngineFixture({query,revision:()=>1,materialAt:get,generatedMaterialAt:get});
 const id=f.selectAndSpawn({proposals:[{id:'scarefiend',point:[.5,-2,.5],rarityRoll:0}],observer:[8,-2,.5],homeChunk:'0,0,0'});
 assert.ok(id);const cow=f.spawnOriginal('cow',[1.7,-2,.5]);assert.ok(cow);
 f.advancePopulation(FIXED_STEP);assert.deepEqual(beastRenderPresentation(f.get(id)),{style:2,motion:0,intent:-2});
 f.advancePopulation(FIXED_STEP,[{id,targetId:cow}]);assert.deepEqual(beastRenderPresentation(f.get(id)),{style:2,motion:0,intent:2});
 assert.equal(beastRenderPresentation(f.get(cow)).style,0);f.dispose();
});
test('render state preserves original and downed interpretation',()=>{
 const a={species:{id:'snowdrifter'},velocity:[2,0,0],motionMode:'roll',state:'active'};
 assert.deepEqual(beastRenderPresentation(a),{style:1,motion:1,intent:2});
 assert.equal(beastRenderPresentation({...a,state:'downed'}).intent,0);
 assert.deepEqual(beastRenderPresentation({...a,species:{id:'cow'},visual:'attack'}),{style:0,motion:1,intent:1});
 assert.equal(beastRenderPresentation({...a,velocity:[0,0,0]}).intent,0);
 for(const [id,style] of [['dunewalker',3],['aurora-wisp',4],['glimmerstag',5],['crystal-snail',6],['lantern-beetle',7]])assert.equal(beastRenderPresentation({...a,species:{id}}).style,style);
});
