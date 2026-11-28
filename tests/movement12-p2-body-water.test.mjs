import test from 'node:test';
import assert from 'node:assert/strict';
import {VoxelWorld,BLOCK,collides} from '../src/voxel.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {waterCell} from '../src/block-packs/pack-2/water.mjs';
import {waterImmersion,waterHeadImmersion,stepPlayer} from '../src/physics.mjs';
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9, a+' != '+b);
const actor=(o={})=>({x:1,z:.5,feet:200,yaw:Math.PI/2,pitch:0,vX:0,vY:0,vZ:0,onGround:false,coyote:0,jumpBuffer:0,...o});
test('actual upper water: body footprint half and corner quarter occupancy',()=>{
 const w=new Pack2LiveWorld(new VoxelWorld(179));
 for(const y of [200,201])assert.equal(w.set(1,y,0,76),true);
 near(waterImmersion(w,actor()),.5);near(waterImmersion(w,actor({z:1})),.25);
 assert.ok(waterImmersion(w,actor({x:.95}))>.35);
});
test('actual upper prism: exact clipped slope and independent head occupancy',()=>{
 const w=new Pack2LiveWorld(new VoxelWorld(179));
 assert.equal(w.placePack2(0,200,0,76,waterCell({level:4,flow:'east'})),true);
 near(waterImmersion(w,actor({x:.5,feet:200.5})),.0625*.28/4/1.78);
 assert.equal(waterHeadImmersion(w,actor({x:.5})),0);
 assert.equal(w.set(0,200,0,76),true);assert.equal(w.set(0,201,0,76),true);
 assert.equal(waterHeadImmersion(w,actor({x:.5})),1);
 const restored=new Pack2LiveWorld(VoxelWorld.restore(w.save()),w.pack2Snapshot().cells);
 assert.equal(waterImmersion(restored,actor({x:.5})),1);
});
test('body occupancy has at most twelve original state lookups',()=>{
 let n=0;const w={getPack2State(){n++;return waterCell();}};
 assert.equal(waterImmersion(w,actor({z:1,feet:200.8})),1);assert.equal(n,12);
});
