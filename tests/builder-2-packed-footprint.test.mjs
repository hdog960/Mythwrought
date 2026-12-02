import test from 'node:test';
import assert from 'node:assert/strict';
import {OrderedFootprint} from '../src/building-pool/builder-2/ordered-footprint.mjs';
import {getPackedS48CityWall as previous} from '../src/building-pool/builder-2/packed-s48-wall-source.mjs';
import {getPackedS48CityWall as candidate} from '../src/building-pool/builder-2/packed-s48-footprint-source.mjs';
test('bounded footprint insertion order and disposal',()=>{const s=new OrderedFootprint(9,8);s.add(8,7);s.add(0,0);s.add(8,7);assert.deepEqual([...s],[[8,7],[0,0]]);assert.equal(s.has(-1,0),false);assert.throws(()=>s.add(9,0));assert.equal(s.dispose().typedBytes,0);});
test('changed wall footprint path preserves ordered cells and metadata',()=>{for(let i=0;i<2;i++){const a=previous(i),b=candidate(i);try{const {modules:am,...aa}=a.blueprint,{modules:bm,...bb}=b.blueprint;assert.deepEqual(aa,bb);assert.equal(am.length,bm.length);for(let j=0;j<am.length;j++){assert.equal(am[j].role,bm[j].role);assert.equal(am[j].id,bm[j].id);assert.equal(am[j].cells.length,bm[j].cells.length);const it=bm[j].cells[Symbol.iterator]();for(const row of am[j].cells)assert.deepEqual(row,it.next().value);assert.equal(it.next().done,true);}assert.equal(b.stats().retainedFootprintBytes,0);}finally{a.dispose();b.dispose();}}});
