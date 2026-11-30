import {test} from 'node:test';
import assert from 'node:assert/strict';
import {baseBlock,BLOCK} from '../src/voxel.mjs';
import {naturalCaveCorridor} from '../src/exploration-cues.mjs';
import {observeNaturalCave} from '../src/age-of-discovery/owner-observations.mjs';
function generatedCaveTests(assert){
 const seed=179;
 const world={seed,get:(x,y,z)=>baseBlock(x,y,z,seed)};
 let pos=null;
 outer:for(let x=-48;x<=48;x++)for(let z=-48;z<=48;z++)for(let y=-1;y<=8;y++){
 const p={x:x+.5,feet:y,z:z+.5};if(naturalCaveCorridor(world,p)){pos=p;break outer;}
 }
 assert(pos!==null,"original generated cave found");
 const a={worldId:"w",profileId:"p",generation:"g",actorId:"a",sourceRevision:"v1",locationId:"fixture:surveyed-original-cell",mode:"survival",resident:true,active:true,grounded:true,world,position:pos};
 const run=(frame=a,verify=()=>true)=>observeNaturalCave({read:()=>frame,verifyLocation:verify});
 assert(run().ok,"original generated source readback");assert(run().observation.cell[1]===pos.feet,"exact y");
 assert(!run({...a,position:{...pos,feet:-20}}).ok,"deep substrate not misidentified");
 const blocked={...world,get:(x,y,z)=>x===Math.floor(pos.x)&&y===pos.feet&&z===Math.floor(pos.z)?BLOCK.STONE:baseBlock(x,y,z,seed)};
 assert(!run({...a,world:blocked}).ok,"edited obstruction denied");
 assert(!run({...a,position:{...pos,feet:20}}).ok,"surface air denied");
 assert(!run({...a,grounded:false}).ok,"airborne denied");
 assert(!run(a,()=>false).ok,"no authority");
 return pos;
}
test('legacy seeded natural cave observation and edit denial',()=>generatedCaveTests((ok,msg)=>assert.ok(ok,msg)));
