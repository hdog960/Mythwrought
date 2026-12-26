import test from'node:test';import assert from'node:assert/strict';import {readFileSync} from'node:fs';import{createHash}from'node:crypto';import{validateExteriorPlan,prepareWatchtowerExteriorPlan,exteriorSearchProfiles,selectExteriorPlan}from'../tools/civilization/prepare-watchtower-exterior-plan.mjs';import{sourceOwnerKeys}from'./helpers/civ-prestige-visual-views.mjs';
const plot={origin:[0,5,0]},source={envelope:{width:4,depth:4}},rows=[{at:[0,5,0]},{at:[3,6,3]}],owners=sourceOwnerKeys(rows),plan={owners,uncovered:[],views:[{seat:[5,5,2],countable:owners}]};test('outside camera plan preserves every source owner',()=>assert.deepEqual(validateExteriorPlan(plan,plot,source,rows),plan));test('positive owner union cannot conceal inside camera',()=>assert.throws(()=>validateExteriorPlan({...plan,views:[{seat:[2,5,2],countable:owners}]},plot,source,rows),/inside original/));test('missing camera coverage refuses before browser',()=>assert.throws(()=>validateExteriorPlan({...plan,views:[{seat:[5,5,2],countable:[]}]},plot,source,rows),/misses/));test('mismatched source or pair seal refuses before inspecting terrain',async()=>{const b=Buffer.from('x'),pin=createHash('sha256').update(b).digest('hex');await assert.rejects(prepareWatchtowerExteriorPlan(b,b,{sourceVersion:'0'.repeat(64),pairSha256:pin}));await assert.rejects(prepareWatchtowerExteriorPlan(b,b,{sourceVersion:pin,pairSha256:'0'.repeat(64)}));});

const largeSource={envelope:{width:50,height:32,depth:55}},largePlot={origin:[3426,8,-2820]},largeRows=[{at:[3426,8,-2820]},{at:[3475,39,-2766]}],largeOwners=sourceOwnerKeys(largeRows);
const full={owners:largeOwners,uncovered:[],views:[{seat:[3451,8,-2746],countable:largeOwners}]};
test('large exact 50x55 native footprint gets the empirically witnessed first-pass wide profile',()=>{
 const [wide,close]=exteriorSearchProfiles(largeSource,largePlot);
 assert.equal(wide.strategy,'wide-source-first');assert.equal(wide.aspect,596/459);assert.deepEqual(wide.distances,[10,18,24,30]);
 assert.equal(wide.requireSourceSight,true);assert(wide.seatFilter([3451,8,-2746]));assert(!wide.seatFilter([3451,6,-2746]));assert.equal(close.strategy,'stock-owner-union');
});
test('small source retains exact stock search and never pays wide-scan overhead',()=>{
 const [small,...others]=exteriorSearchProfiles(source,plot);assert.equal(others.length,0);assert.deepEqual(small.distances,[4,8,12,18,26]);assert.equal(small.strategy,'stock-owner-union');
});
test('complete wide plan wins, retaining every exact owner and outside seat',()=>{
 let calls=0;const chosen=selectExteriorPlan({},largePlot,largeSource,largeRows,(_,r,o)=>{calls++;assert.deepEqual(r,largeRows);assert.equal(o.requireSourceSight,true);return full;});
 assert.equal(calls,1);assert.equal(chosen.framingStrategy,'wide-source-first');assert.deepEqual(chosen.owners,largeOwners);
});
test('wide missing owners fall back once to exact stock search, not a reduced owner set',()=>{
 let calls=0;const chosen=selectExteriorPlan({},largePlot,largeSource,largeRows,(_,r,o)=>{calls++;assert.deepEqual(r,largeRows);return calls===1?{...full,uncovered:[largeOwners[0]],views:[{...full.views[0],countable:largeOwners.slice(1)}]}:full;});
 assert.equal(calls,2);assert.equal(chosen.framingStrategy,'stock-owner-union');assert.deepEqual(chosen.owners,largeOwners);
});
test('invalid wide positive plan cannot hide inside camera, absent source owner or fake coverage',()=>{
 assert.throws(()=>selectExteriorPlan({},largePlot,largeSource,largeRows,()=>({...full,views:[{seat:[3427,8,-2819],countable:largeOwners}]})),/inside original/);
 assert.throws(()=>selectExteriorPlan({},largePlot,largeSource,largeRows,()=>({...full,owners:largeOwners.slice(1)})));
 assert.throws(()=>selectExteriorPlan({},largePlot,largeSource,largeRows,()=>({...full,views:[{...full.views[0],countable:largeOwners.slice(1)}]})),/misses/);
});
test('incomplete wide and incomplete stock must remain a refusal before browser',()=>{
 let n=0;assert.throws(()=>selectExteriorPlan({},largePlot,largeSource,largeRows,()=>{n++;return {...full,uncovered:[largeOwners[0]]};}));assert.equal(n,2);
});