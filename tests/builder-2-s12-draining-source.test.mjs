import test from 'node:test';
import assert from 'node:assert/strict';
import {getPackedS48CityWall as prior} from '../src/building-pool/builder-2/packed-s48-footprint-source.mjs';
import {getPackedS48CityWall as next} from '../src/building-pool/builder-2/packed-s48-draining-source.mjs';
import {DrainingPackedWallCells} from '../src/building-pool/builder-2/draining-packed-wall-cells.mjs';
test('two complete exact passes then release all packed chunks',()=>{
 for(let i=0;i<2;i++){const a=prior(i),b=next(i);try{
 const meta=bp=>({...bp,modules:bp.modules.map(({cells,...m})=>({...m,length:cells.length}))});
 assert.deepEqual(meta(a.blueprint),meta(b.blueprint));const initial=b.stats().remainingSourcePayloadBytes;
 for(let p=0;p<2;p++){for(let j=0;j<a.blueprint.modules.length;j++){const it=a.blueprint.modules[j].cells[Symbol.iterator]();for(const r of b.blueprint.modules[j].cells){const q=it.next();assert.equal(q.done,false);assert.deepEqual(r,q.value);}assert.equal(it.next().done,true);}assert.equal(b.stats().remainingSourcePayloadBytes,p===0?initial:0);}
 assert.throws(()=>b.blueprint.modules[0].cells[Symbol.iterator]().next());assert.equal(b.stats().retainedFootprintBytes,0);
 }finally{a.dispose();b.dispose();}}
});
test('cancelled drain releases all source storage',()=>{const s=new DrainingPackedWallCells(16,16,32);for(let y=0;y<20;y++)for(let z=0;z<16;z++)for(let x=0;x<16;x++)s.put('r',x,y,z,'builtin:stone');const m=s.seal()[0];for(const _ of m.cells){}const it=m.cells[Symbol.iterator]();it.next();it.return();assert.equal(s.stats().remainingSourcePayloadBytes,0);assert.equal(s.closed,true);});
