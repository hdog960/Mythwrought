import test from'node:test';
import assert from'node:assert/strict';
import {readFileSync}from'node:fs';
import{SETTLED_FOOT_OFFSETS,assessSettledStockPredictions,predictSettledStockView,screenSettledStockCameraPlan}from'./helpers/civ-prestige-settled-camera.mjs';
const fixture=JSON.parse(readFileSync(new URL('./fixtures/civ-prestige-settled-camera-forge02-numeric.json',import.meta.url)));
const judge=v=>assessSettledStockPredictions(v.nominal,v.probes);

test('actual Forge02 floor threshold is reproduced by stock numeric forecasts',()=>{
 assert.equal(fixture.actual.length,2);
 assert.equal(fixture.actual[0].live.ready,true);assert.equal(fixture.actual[1].live.ready,false);
 assert(fixture.actual[0].live.feet>=16&&fixture.actual[1].live.feet<16);
 assert.deepEqual(fixture.actual[1].live.ineligible,['sky:110,414,1']);
 for(const v of fixture.actual){assert.deepEqual(v.nominal.ineligible,[]);const r=judge(v);assert.equal(r.ready,false);assert.deepEqual(r.failures.map(x=>x.offset),[-.04,-.011]);}
 assert(judge(fixture.actual[1]).failures.some(x=>x.ineligible.includes('sky:110,414,1')));
});
test('corrected exact stock plans have 26 complete stable owners across both sides',()=>{
 const results=fixture.fixed.map(judge);assert.deepEqual(results.map(v=>v.ready),[true,true]);
 assert.deepEqual(results.map(v=>v.stable.length),[20,14]);
 assert.deepEqual([...new Set(results.flatMap(v=>v.stable))].sort(),fixture.owners);
 assert(results.every(v=>v.authority===false&&v.predictionOnly===true));
});
test('a single unstable owner, missing forecast or invalid sample fails closed',()=>{
 const x=structuredClone(fixture.fixed[0]);x.probes[0].prediction.ineligible=[x.probes[0].prediction.visible[0]];
 assert.equal(judge(x).ready,false);assert.throws(()=>assessSettledStockPredictions(x.nominal,x.probes.slice(1)),/Bounded/);
 const y=structuredClone(fixture.fixed[0]);y.probes[0].offset=.5;assert.throws(()=>judge(y));
 const z=structuredClone(fixture.fixed[0]);z.probes[0].prediction.target[0]+=1;assert.throws(()=>judge(z));
});
test('strict stable cover does not credit owners visible only at nominal feet',()=>{
 const x=structuredClone(fixture.fixed[0]),owner=x.nominal.visible[0];for(const p of x.probes)p.prediction.visible=p.prediction.visible.filter(k=>k!==owner);
 const r=judge(x);assert(r.ready);assert(!r.stable.includes(owner));
 assert.deepEqual(SETTLED_FOOT_OFFSETS,[-.04,-.011,-.01,-.009,0,.02]);
});
test('public preflight bound rejects noninteger seats, excessive view count and fake labels',()=>{
 const rows=[{at:[0,5,0]}],view={label:'a',seat:[0,5,0],target:[1,5,0]};
 assert.throws(()=>predictSettledStockView({},rows,{...view,seat:[0,5.001,0]}),/Exact stock camera seat/);
 assert.throws(()=>screenSettledStockCameraPlan({},rows,Array(7).fill(view)),/Bounded/);
 assert.throws(()=>screenSettledStockCameraPlan({},rows,[{...view,label:''}]),/Unique/);
});