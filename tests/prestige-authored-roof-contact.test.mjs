import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {inspectAuthoredRoofContact, requireAuthoredRoofContact} from '../tools/civilization/prestige-authored-roof-contact.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),v=(x,y,z,kind,material='pack2:013')=>({x,y,z,kind,material}),bp=voxels=>({id:'synthetic-roof-collision-test',voxels}),check=x=>inspectAuthoredRoofContact(x,hash(x));
test('rooted solid stack and intentional horizontally supported slate overhang pass',()=>{
  const x=bp([v(0,0,0,'foundation'),v(0,1,0,'wall'),v(0,2,0,'roof','pack3:025'),v(1,2,0,'roof','pack3:025'),v(2,2,0,'roof','pack3:025')]);
  const r=check(x);assert.equal(r.state,'verified');assert.equal(r.rootedRoofCells,3);
});
test('adjacent nominal stacked partial roofing is not physical bearing',()=>{
  for(const material of ['pack3:025','pack3:026']){
    const x=bp([v(0,0,0,'foundation'),v(0,1,0,'wall'),v(0,2,0,'roof',material),v(0,3,0,'roof',material)]);
    const r=check(x);assert.equal(r.state,'refused');assert.equal(r.unsupportedRoofCells,1);assert(r.unsupported[0].verticalGap>.7);
    assert.throws(()=>requireAuthoredRoofContact(x,hash(x)),e=>e.code==='AUTHORED_ROOF_CONTACT_REFUSAL'&&e.report.unsupportedRoofCells===1);
    const y=structuredClone(x);y.voxels[2].material='pack2:013';assert.equal(check(y).rootedRoofCells,2);
  }
});
test('partial beam itself floats even over solid backing; replacing it by actual cube repairs contact',()=>{
  const x=bp([v(0,0,0,'foundation'),v(0,1,0,'roof','pack2:015'),v(0,2,0,'roof','pack2:015')]);
  assert.equal(check(x).unsupportedRoofCells,2);const y=structuredClone(x);y.voxels[1].material='pack2:013';assert.equal(check(y).unsupportedRoofCells,1);y.voxels[2].material='pack2:013';assert.equal(check(y).rootedRoofCells,2);
});
test('corner-only adjacency and isolated near-wall roof do not count',()=>{
 const x=bp([v(0,0,0,'foundation'),v(0,1,0,'roof'),v(1,1,1,'roof'),v(3,1,0,'roof')]);assert.equal(check(x).unsupportedRoofCells,2);
});
test('unresolved roof variant or material cannot pass, stale payload refused',()=>{
 const x=bp([v(0,0,0,'foundation'),v(0,1,0,'roof','pack5:080')]);assert.equal(check(x).state,'refused');assert.equal(check(x).reason,'roof-contact-unresolved');assert.equal(inspectAuthoredRoofContact(x,'0'.repeat(64)).reason,'unverified-exact-source');
});
test('non-voxel and no-roof sources not falsely labelled physically verified',()=>{
 const x={id:'compiled',placements:[{at:[0,0,0],role:'roof'}]};assert.equal(check(x).state,'not-applicable');assert.equal(check(bp([v(0,0,0,'foundation')])).state,'not-applicable');
});
test('duplicate coordinates refused; fixture occupancy never counts as structural bearing',()=>{
 const x=bp([v(0,0,0,'foundation'),v(0,1,0,'wall'),v(0,1,0,'roof')]);assert.equal(check(x).reason,'invalid-or-duplicate-authored-structural-cell');const y=bp([v(0,0,0,'foundation'),v(0,1,0,'fixture'),v(0,2,0,'roof')]);assert.equal(check(y).unsupportedRoofCells,1);
});
