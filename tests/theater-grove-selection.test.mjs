import test from 'node:test';
import assert from 'node:assert/strict';
import {retainDisjointTheaterGrove} from '../tools/civilization/theater-grove-selection.mjs';
const candidate={plan:{bounds:{min:[352,11,1956],max:[394,28,1996]}},approaches:[[[374,10,1996],[374,10,1997],[374,10,1998],[374,10,1999],[374,10,2000]]]};
const road={route:[[374,10,2003],[374,10,2002],[374,10,2001],[374,10,2000]]},setbacks=1;
const g=(...cells)=>({ok:true,record:{cells}});
test('disjoint genuine selected shape retains all unrelated groups and claims',()=>{
 const grove=g([395,9,1934,7],[395,10,1934,7],[396,5,1936,4],[398,9,1937,7]);
 assert.deepEqual([...retainDisjointTheaterGrove({grove,candidate,road,setbacks})].sort(),['395,1934','396,1936','398,1937']);
 assert.equal(grove.record.cells.length,4);
});
test('any footprint, full setback, approach, road or gap overlap keeps strict grove branch',()=>{
 for(const cell of [[353,11,1957,7],[351,12,1955,7],[394,20,1996,7],[374,12,1999,7],[374,12,2002,7],[500,12,500,7]]){
  const gapFills=[{at:[500,6,500]}],grove=g([396,5,1936,4],cell);
  assert.equal(retainDisjointTheaterGrove({grove,candidate,road,setbacks,gapFills}),null);
 }
});
test('malformed or unauthenticated source does not permit no-grove branch',()=>{
 assert.equal(retainDisjointTheaterGrove({grove:{ok:false,record:{cells:[[395,9,1934,7]]}},candidate,road,setbacks}),null);
 assert.equal(retainDisjointTheaterGrove({grove:g([395,9,1934]),candidate,road,setbacks}),null);
});
