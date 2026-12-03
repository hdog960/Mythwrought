import test from 'node:test';
import assert from 'node:assert/strict';
import {veilreachConnectedBounds,veilreachSeamPlaneOptions,chooseVeilreachGlobalSeam} from '../src/veilreach/native-volume-witnessed-shell.mjs';
import {runtimeMeshKey,runtimeSectionBounds} from '../src/world-height.mjs';
const row=(cx,cz,section)=>({cx,cz,section,key:runtimeMeshKey(cx,cz,section)});
test('connected owners form exact bounded rectangles, never absorb absent or duplicate owners',()=>{
 const rows=[row(3,1,5),row(3,2,5),row(3,1,6),row(3,2,6)];
 assert.deepEqual(veilreachConnectedBounds(rows),{origin:[48,runtimeSectionBounds(5).minY,16],end:[64,runtimeSectionBounds(6).maxY+1,48]});
 assert.equal(veilreachConnectedBounds(rows.slice(1)),null);
 assert.equal(veilreachConnectedBounds([rows[0],rows[0]]),null);
 assert.equal(veilreachConnectedBounds([row(0,0,1),row(2,0,1)]),null);
 assert.ok(veilreachConnectedBounds([row(-1,-1,5),row(-1,-1,6)]));
});
test('global edge constraints resolve plane ambiguity and reject inconsistent solutions',()=>{
 const opts=veilreachSeamPlaneOptions(2,2,()=>0,()=>0,[1,1,1,1]);assert.equal(opts.length,2);
 const e=(n)=>({edges:n?new Map([['edge',n]]):new Map()});
 const fixed=Array.from({length:5},()=>[e(0)]);
 const result=chooseVeilreachGlobalSeam([[e(0),e(1)],...fixed],new Map([['edge',1]]));
 assert.ok(result);assert.equal(result.solution[0].edges.get('edge'),1);
 assert.equal(chooseVeilreachGlobalSeam([[e(0),e(1)],...fixed],new Map([['edge',2]])),null);
 assert.equal(chooseVeilreachGlobalSeam([[e(0),e(0)],...fixed],new Map()),null);
});
