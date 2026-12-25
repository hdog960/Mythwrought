import assert from 'node:assert/strict';
import test from 'node:test';
import {approvedSolidTradeWallCells,orientedTradeShape} from '../src/civilization/trade-materializer.mjs';
const id='r2:butcher:temperate:small:01',version='b48ce634df9d13ff4124c9760803636050058b8fa4a277cf8a77df69aa0c40a0';
const voxels=Array.from({length:468},(_,i)=>({x:i%20,y:1+Math.floor(i/20),z:0,kind:'wall',material:'pack2:015'}));
const bp={id,voxels:[...voxels,{x:0,y:0,z:0,kind:'floor',material:'pack2:013'},{x:0,y:0,z:1,kind:'decor',material:'pack2:015'}],openings:[{x:0,y:1,z:3}]};
test('owner approved exact source wall cells only; ordinary log placement remains unchanged',()=>{
 const keys=approvedSolidTradeWallCells(bp,version);assert.equal(keys.size,468);assert(!keys.has('0,0,0')&&!keys.has('0,0,1'));assert.equal(approvedSolidTradeWallCells(bp,'0'.repeat(64)).size,0);assert.equal(approvedSolidTradeWallCells({...bp,id:'different'},version).size,0);
 assert.throws(()=>approvedSolidTradeWallCells({...bp,voxels:bp.voxels.slice(1)},version),/changed/);
 assert.throws(()=>approvedSolidTradeWallCells({...bp,openings:[{x:1,y:1,z:0}]},version),/opening/);
 const shape=orientedTradeShape('pack2:013',0,0);assert.equal(shape.numericId,59);assert.deepEqual(shape.collisionBoxes,[[0,0,0,1,1,1]]);assert.notDeepEqual(orientedTradeShape('pack2:015',0,0).collisionBoxes,shape.collisionBoxes);
});