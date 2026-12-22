import test from 'node:test';
import assert from 'node:assert/strict';
import {frostwardTempleSource as s,frostwardExactCityHillDimensions,openFrostwardSelfService} from '../src/civilization/frostward-temple.mjs';
import {frozenAlphaBuildingDisposition,alphaBuildingDisposition} from '../src/civilization/alpha-building-scope.mjs';
import {snowCityServices} from '../src/civilization/city-capability.mjs';
import {stockTempleDiscoveryKeys} from '../src/age-of-integration/private-temple-discovery.mjs';
const bp={id:s.canonicalId,category:'temple',biome:'snow',size:'large',extents:{x:23,y:27,z:24}};
const p={canonicalId:s.canonicalId,sourceVersion:s.sourceVersion,turns:0,origin:[-398,8,1969]};
test('only the reviewed source can supply the temple footprint to Snow City hill',()=>{
  const d=(b=bp,plan=p,h=s.sourceVersion)=>frostwardExactCityHillDimensions(b,plan,h);
  assert.deepEqual(d(),[23,27,24]);
  assert.equal(d({...bp,extents:{...bp.extents,y:26}}),null);
  assert.equal(d({...bp,category:'theater'}),null);
  assert.equal(d({...bp,biome:'temperate'}),null);
  assert.equal(d(bp,{...p,turns:1}),null);
  assert.equal(d(bp,{...p,origin:[0,0]}),null);
  assert.equal(d(bp,p,s.predecessor),null);
  assert.equal(d(bp,p,s.relocated),null);
});
test('Alpha intake carries the same approved slot, never the predecessor geometry',()=>{
  assert.equal(frozenAlphaBuildingDisposition(s.canonicalId,s.predecessor),'alpha');
  assert.equal(alphaBuildingDisposition(s.canonicalId,s.sourceVersion),'alpha');
  assert.equal(alphaBuildingDisposition(s.canonicalId,s.predecessor),undefined);
  assert.equal(alphaBuildingDisposition(s.canonicalId,s.relocated),undefined);
});
test('only the exact Snow City temple receiver, no alternate turn or invalid lease',()=>{
  const rows=snowCityServices.filter(r=>r.canonicalId===s.canonicalId);
  assert.equal(rows.length,1);
  assert.equal(rows[0].sourceVersion,s.sourceVersion);
  assert.deepEqual(rows[0].turns,[0]);
  assert.ok(stockTempleDiscoveryKeys.includes('frostward'));
  assert.equal(openFrostwardSelfService({isCurrent:()=>false,getWorld:()=>{throw new Error('stale lease must not read world');}},null,[p]),null);
});
