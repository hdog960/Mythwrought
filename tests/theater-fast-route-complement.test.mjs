import test from 'node:test';
import assert from 'node:assert/strict';
import {BLOCK} from '../src/voxel.mjs';
import {compileTheaterFastRoute,verifyTheaterFastMovement} from '../tools/civilization/theater-fast-route-complement.mjs';
test('stock grounded theater route passes all exact steps, short door/spectator only; closed lane or missed audience refuses',()=>{
 const map=new Map(),key=(...p)=>p.join();for(let x=-2;x<=12;x++)for(let z=-2;z<=4;z++)map.set(key(x,0,z),BLOCK.STONE);
 const world={get(...p){return map.get(key(...p))??BLOCK.AIR;}};
 const road=[[.5,1,.5],[1.5,1,.5]],walk={course:[2,3,4,5].map(x=>({x,feet:1,z:0}))},
 inside=[5,6,7,8,9].map(x=>[x+.5,1,.5]),audience=inside.at(-1),threshold={at:[4,1,0]};
 const args={world,road,walk,inside,audience,threshold},proof=compileTheaterFastRoute(args);
 assert.equal(proof.route.length,10);assert.deepEqual(proof.segments.map(s=>s.points.length),[4,3]);assert(proof.native.ok&&!proof.authority);
 assert.throws(()=>compileTheaterFastRoute({...args,audience:[10.5,1,.5]}),/spectator/);
 for(let y=1;y<=3;y++)for(let z=-2;z<=4;z++)map.set(key(4,y,z),BLOCK.STONE);
 assert.throws(()=>compileTheaterFastRoute(args),/TARGET_NOT_REACHED/);
 assert.throws(()=>verifyTheaterFastMovement({proof,report:{route:proof.route,schema:'legacy'}}));
});
