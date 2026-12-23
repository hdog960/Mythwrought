import test from 'node:test';
import assert from 'node:assert/strict';
import {chunkWindow} from '../src/voxel.mjs';
import {runtimeMeshKey,UpperIndexedMap} from '../src/world-height.mjs';
import {planHeightStream,surfaceTurnExchange} from '../src/world-height-stream.mjs';
import {veilreachSideFrustum} from '../src/veilreach/native-volume-frustum.mjs';
import {veilreachProductionVP} from '../src/veilreach/native-volume-appearance.mjs';

test('one hidden upper slot follows a grounded turn without changing body, travel or the normal plan',()=>{
 const player={x:7.5,feet:20,z:7.5,onGround:true,vX:0,vZ:0};
 const world={pack2Cells:new UpperIndexedMap()};
 for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++)world.pack2Cells.set([16*x,20,16*z].join(','),61);
 const legacy=chunkWindow(player.x,player.z).map(c=>({...c,section:0}));
 const candidates=[],plan=planHeightStream(world,player,legacy,candidates);
 assert.deepEqual(plan,planHeightStream(world,player,legacy));
 const chunks=new Map(plan.map(c=>[runtimeMeshKey(c.cx,c.cz,c.section),{count:3}]));
 const body=runtimeMeshKey(0,0,1);
 assert(chunks.has(body)&&!candidates.some(c=>c.key===body));
 for(const c of candidates)if(chunks.has(c.key))chunks.get(c.key).visualBounds=c.bounds;
 const view=yaw=>veilreachSideFrustum(veilreachProductionVP({eye:[7.5,21.55,7.5],aspect:2,tan:.72,
  forward:[Math.sin(yaw),0,Math.cos(yaw)],right:[-Math.cos(yaw),0,Math.sin(yaw)],up:[0,1,0]}));
 const choose=(yaw,p=player)=>surfaceTurnExchange(candidates,view(yaw),p,chunks);
 assert.equal(choose(-Math.PI/2),null);
 assert.equal(choose(.95,{...player,vX:1}),null);
 const {retire,next}=choose(.95);
 assert.equal(next.key,runtimeMeshKey(1,1,1));
 assert.notEqual(retire,body);
 const old=chunks.get(retire);
 old.waterCount=6; // Unknown transparent bounds protect a potential visible overhang.
 assert.notEqual(choose(.95)?.retire,retire);
 chunks.delete(retire);chunks.set(next.key,{count:3,visualBounds:next.bounds});
 assert(chunks.has(body)&&chunks.size===plan.length);
 for(const yaw of [.95,.951,.949,.95])assert.equal(choose(yaw),null);
 assert.equal(choose(-Math.PI/2).next.key,retire);
 world.pack2Cells.delete('16,20,16');
 const normal=[];
 assert.deepEqual(planHeightStream(world,player,legacy,normal),planHeightStream(world,player,legacy));
 assert.deepEqual(normal,[]);
});
