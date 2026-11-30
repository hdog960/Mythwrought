import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getEn16Buildings} from '../src/building-pool/builder-d-enlightenment/en16-buildings.mjs';
import {auditEn13Pairs} from '../src/building-pool/builder-d-enlightenment/en13-physical-overlays.mjs';
import * as api from '../src/builder-assets/pack2.mjs';

test('EN16 actual Pack2 static paired door states and source clearance',()=>{
 const expected=new Map([['r2:tailor:desert:small:03',4],['r2:jeweler:temperate:medium:03',5]]);
 for(const bp of getEn16Buildings()){
  const results=auditEn13Pairs(bp,api);
  assert.equal(results.length,expected.get(bp.id));
  for(const r of results){
   assert.equal(r.qualified,true,JSON.stringify(r));
   assert.equal(r.leaves.length,4);
   assert.ok(r.openClear&&r.closedBlocks&&!r.otherCollision);
   assert.ok(r.largestClosedProjectedGap<.56);
   assert.equal(r.livePlaced,false);
   assert.equal(r.quotaDelta,0);
  }
 }
});
