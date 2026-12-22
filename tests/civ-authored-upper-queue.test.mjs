import assert from 'node:assert/strict';
import test from 'node:test';
import {pickVisibleAuthoredUpperQueue} from '../src/world-height-stream.mjs';
import {runtimeMeshKey} from '../src/world-height.mjs';

const item=(x,z,s)=>[runtimeMeshKey(x,z,s),[x,z,s]];
const land=item(-2,0,0), roof=item(1,0,1), inner=item(-1,0,0), front=item(2,0,0);
const planes=[{p:[1,0,0,0],m:[1,0,0,0]}], player={x:0,z:0,feet:12,onGround:true,vX:0,vZ:0};
function check({queue=[land,roof],blocked=[],water=[],authored=[],upper=true,visible=planes,body=[],skip=[],w={},view=player}={}){
 const world={get(){},edits:new Map(),pack2Cells:new Map(),base:{environmentOasisWaterEntries(){}},
  manual14Layer:{entriesInSection:()=>[],upperOccupied:k=>upper&&k===roof[0]},
  pack2WaterSectionEntries:(x,z)=>water.includes(x)?[['-31,4,0',{id:76}]]:[],...w};
 for(const p of authored)world.edits.set(p,10);
 return pickVisibleAuthoredUpperQueue(world,queue,visible,view,new Set(queue.map(i=>i[0]).filter(k=>!blocked.includes(k))),
  new Set(body),k=>!skip.includes(k));
}
test('existing authored visible roof gets the positively offscreen dry outer slot in the queue, using stock ready flags',()=>{
 assert.equal(check(),roof);
 assert.equal(check({skip:[roof[0]]}),land);
 assert.equal(check({blocked:[roof[0]]}),land);
 assert.equal(check({queue:[land,front,roof]}),land);
});
test('body, inner, visible, owned, wet, unknown and moving work cannot be overtaken',()=>{
 assert.equal(check({queue:[inner,roof]}),inner);
 assert.equal(check({queue:[front,roof]}),front);
 assert.equal(check({body:[land[0]]}),land);
 assert.equal(check({authored:['-31,4,0']}),land);
 assert.equal(check({water:[-2]}),land);
 assert.equal(check({upper:false}),land);
 assert.equal(check({visible:null}),land);
 assert.equal(check({w:{pack2WaterSectionEntries:undefined}}),land);
 assert.equal(check({view:{...player,vZ:.1}}),land);
});
