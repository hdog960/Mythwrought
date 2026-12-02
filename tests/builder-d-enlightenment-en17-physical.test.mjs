import {test} from 'node:test';
import assert from 'node:assert/strict';
import {getEn17Buildings} from '../src/building-pool/builder-d-enlightenment/en17-buildings.mjs';
import {getEn16Buildings} from '../src/building-pool/builder-d-enlightenment/en16-buildings.mjs';
import {auditEn13Pairs} from '../src/building-pool/builder-d-enlightenment/en13-physical-overlays.mjs';
import {auditEn13Mixed} from '../src/building-pool/builder-d-enlightenment/en13-mixed-audit.mjs';
import {seatEn15Fixtures} from '../src/building-pool/builder-d-enlightenment/en15-mount-preview.mjs';
import * as api from '../src/builder-assets/pack2.mjs';

test('EN17 actual Pack2 static paired door states and source clearance',()=>{
 const expected=[5,6];
 for(const [i,bp] of getEn17Buildings().entries()){
  const results=auditEn13Pairs(bp,api);assert.equal(results.length,expected[i]);
  for(const r of results){assert.equal(r.qualified,true,JSON.stringify(r));assert.equal(r.leaves.length,4);assert.ok(r.openClear&&r.closedBlocks&&!r.otherCollision);assert.ok(r.largestClosedProjectedGap<.56);assert.equal(r.livePlaced,false);}
 }
});
test('EN16 actual mixed fixture geometry and isolated floor seating',()=>{
 for(const [i,bp] of getEn16Buildings().entries()){
  const audit=auditEn13Mixed({...bp,reinforcement:{added:bp.voxels.filter(v=>v.role==='roof bearing pier')}});
  assert.equal(audit.overlaps.length,0);assert.equal(audit.mounts,[29,46][i]);
  const result=seatEn15Fixtures(bp);assert.equal(result.mounts.length,[3,5][i]);
  for(const m of result.mounts){assert.ok(m.contacts>0&&m.delta<0);assert.equal(m.runtimePlacement,false);assert.equal(m.sourceOnly,true);}
 }
});
