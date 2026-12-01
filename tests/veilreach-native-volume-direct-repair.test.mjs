import test from 'node:test';
import assert from 'node:assert/strict';
import {witnessVeilreachCell,veilreachPatchSeam} from '../src/veilreach/native-volume-witnessed-shell.mjs';
const f=(plane,positive,id=4)=>({plane,positive,id});
test('three-axis proof uses incident faces, opposite brackets, and fails on contradictions',()=>{
  assert.deepEqual(witnessVeilreachCell([[f(2,false)],[],[]],[2,5,6]),{accepted:true,id:4});
  assert.deepEqual(witnessVeilreachCell([[],[f(6,true)],[]],[2,5,6]),{accepted:true,id:4});
  assert.deepEqual(witnessVeilreachCell([[f(2,true)],[],[]],[2,5,6]),{accepted:true,id:0});
  assert.deepEqual(witnessVeilreachCell([[],[],[f(2,false,7),f(9,true)]],[2,5,6]),{accepted:true,id:7});
  assert.equal(witnessVeilreachCell([[f(2,false)],[f(5,true)],[]],[2,5,6]).reason,'conflicting-axis');
  assert.equal(witnessVeilreachCell([[f(2,false),f(2,false)],[],[]],[2,5,6]).reason,'duplicate-incident');
  assert.equal(witnessVeilreachCell([[f(0,false)],[],[]],[2,5,6]).reason,'no-axis-witness');
});
test('cut seam is invariant under exact quad subdivision but not displaced geometry',()=>{
  const quad=(y,a,b,c,d)=>[[a,y,b],[a,y,d],[c,y,d],[a,y,b],[c,y,d],[c,y,b]].flatMap(([x,y,z])=>[x,y,z,1,1,1,-z,x,513]);
  const lo=[1,1,1],hi=[15,15,15],whole=quad(5,0,0,16,16),split=quad(5,0,0,8,16).concat(quad(5,8,0,16,16));
  const A=veilreachPatchSeam(whole,lo,hi),B=veilreachPatchSeam(split,lo,hi);
  assert.ok(A.size>0);assert.equal(A.size,B.size);assert.ok([...A].every(([k,v])=>B.get(k)===v));
  assert.ok([...A].some(([k,v])=>veilreachPatchSeam(quad(6,0,0,16,16),lo,hi).get(k)!==v));
});
