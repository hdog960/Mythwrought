import test from 'node:test';
import assert from 'node:assert/strict';
import {rankLocalRoadOutlets} from '../tools/civilization/rank-local-road-outlets.mjs';
const same=(x,z,a,b)=>x===a&&z===b;
test('fixed north socket water, owner and missing bearings are excluded; valid outlet uses two directions',()=>{
 const seen=[];
 const result=rankLocalRoadOutlets({start:[0,10,0],preferred:[0,-5],facing:'north',
 column:(x,z)=>same(x,z,0,-5)?{water:true}:same(x,z,0,-4)?null:{topY:9},
 reserved:(x,z)=>same(x,z,0,-6),blocked:(x,y,z)=>same(x,z,1,-5),isCurrent:()=>true,
 route:function*(_,__,start,end,reserved,{canUseStep}){seen.push(end);assert.equal(reserved(...[0,-6]),true);assert.equal(canUseStep(start,[1,10,-5]),false);return {forward:{ok:true},reverse:{ok:true},route:[start,end]};}});
 assert.deepEqual(result.end,[-1,10,-5]); assert.deepEqual(seen,[result.end]);
 for(const reason of ['water','missing-bearing','reserved-or-unknown','protected-or-unknown','verified-route'])assert(result.outcomes.some(r=>r.reason===reason));
});
test('one-way links fail and no more than four searches run',()=>{
 let checks=0;
 const r=rankLocalRoadOutlets({start:[0,10,0],preferred:[0,-5],facing:'north',column:()=>({topY:9}),
 reserved:()=>false,blocked:()=>false,isCurrent:()=>true,
 route:function*(){checks++;return {forward:{ok:true},reverse:{ok:false}};}});
 assert.equal(checks,4);assert.equal(r.state,'bounded-route-no-fit');
 assert.equal(r.outcomes.filter(r=>r.reason==='no-verified-two-way-road').length,4);
});
test('stale scope refuses before reading a column',()=>{
 const r=rankLocalRoadOutlets({start:[0,10,0],preferred:[0,-5],facing:'north',column:()=>assert.fail('read'),
 reserved:()=>false,blocked:()=>false,isCurrent:()=>false});assert.equal(r.state,'interrupted');
});

test('civic road outlet rejects isolated single paver and disconnected or impossibly steep pairs',async()=>{const {hasAdjacentPavedFrontage}=await import('../tools/civilization/rank-local-road-outlets.mjs');const rows=(...at)=>at.map(at=>({at}));assert.equal(hasAdjacentPavedFrontage(rows([311,5,1049])),false);assert.equal(hasAdjacentPavedFrontage(rows([311,5,1049],[313,5,1049])),false);assert.equal(hasAdjacentPavedFrontage(rows([311,5,1049],[310,8,1049])),false);assert.equal(hasAdjacentPavedFrontage(rows([311,5,1049],[310,6,1049])),true);});
