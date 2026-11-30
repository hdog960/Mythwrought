import test from 'node:test';
import assert from 'node:assert/strict';
import {candidateForRegion} from '../src/forgotten-depths/foundation.mjs';
import {buildGraph,graphStateBinding} from '../src/forgotten-depths/graph.mjs';
import {buildDungeonGeometry} from '../src/forgotten-depths/geometry.mjs';
import {furnishDungeon} from '../src/forgotten-depths/interior.mjs';
import {floodCatalog} from '../src/forgotten-depths/final-traps.mjs';
import {stepPlayer} from '../src/physics.mjs';
import {collides} from '../src/voxel.mjs';

// Dry native gate uses protected branch movement. Wet requires the released
// water-aware movement and collision owner, supplied by its detached harness.
export function exerciseFloodEscape(s,v,engine,wet){
 const water=new Map(wet?s.cells.map(a=>[a.join(","),engine.waterCell()]):[]);
 const world={get:(...a)=>water.has(a.join(","))?76:v.materialAt(...a)??8,getPack2State:(...a)=>water.get(a.join(","))??null};
 const [x,y,z]=s.swimStart,player={x,z,feet:y,yaw:0,pitch:0,vX:0,vZ:0,vY:0,onGround:true,coyote:.09,jumpBuffer:0};
 let frames=0;
 const step=(strafe,forward)=>{engine.stepPlayer(world,player,{strafe,forward,jump:false,swimDown:wet},1/60);frames++;if(engine.collides(world,player.x,player.feet,player.z))throw Error("escape clipping");};
 const submerged=wet&&engine.waterHeadImmersion(world,player)>.99;
 const move=(axis,target,dir)=>{for(let i=0;i<300&&(player[axis]-target)*dir<0;i++)step(axis==="x"?dir:0,axis==="z"?dir:0);if((player[axis]-target)*dir<0)throw Error("escape station unreachable "+s.id);};
 const settle=n=>{for(let i=0;i<n;i++)step(0,0);};
 move("x",s.escape.approach[0]+.05,-1);settle(30);
 move("z",s.escape.stair[2]-.05,1);settle(60);
 move("x",s.escape.exit[0]-.05,1);
 if(Math.abs(player.feet-s.escape.exit[1])>.08||!player.onGround||wet&&engine.waterImmersion(world,player)!==0)throw Error("escape exit not dry and supported "+s.id);
 return {frames,submerged};
}
test('all physical flood basins preserve a walkable dry escape and version deeper footprints',()=>{
 let layouts=0,basins=0,deep=0,cells=0;
 for(let seed=-4;seed<=4;seed++)for(let rx=-3;rx<=3;rx++)for(let rz=-3;rz<=3;rz++){
  const c=candidateForRegion(seed,rx,rz);if(!c)continue;const g=buildGraph(c),b=buildDungeonGeometry(c,g),f=furnishDungeon(b),v=f.view();
  for(const s of floodCatalog(b,f,graphStateBinding(g,{profile:"fixture",sourceVersion:"fd-v14"}))){
   assert.equal(s.id.endsWith(":deep-v1"),s.depth===3);assert.equal(s.escape.wetControl,"descend-while-moving");
   assert.ok(exerciseFloodEscape(s,v,{stepPlayer,collides},false).frames>0);
   basins++;deep+=Number(s.depth===3);cells+=s.cells.length;
  }layouts++;
 }
 assert.deepEqual({layouts,basins,deep,cells},{layouts:83,basins:160,deep:35,cells:4490});
});
